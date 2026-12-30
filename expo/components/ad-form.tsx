import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, Switch, Text, View } from "react-native";

import { Display } from "@/components/display";
import { FilterPill } from "@/components/filter-pill";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { GetPublishFormOutput } from "@/lib/api.gen";
import { type PickedPhoto, photosAvailable, pickPhotos } from "@/lib/photos";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

type Form = GetPublishFormOutput;
type Field = Form["sections"][number]["fields"][number];
type Values = Record<string, string>;

const THUMB = 96;

/** The choices a field offers for the values typed so far. */
function choicesOf(field: Field, values: Values) {
  if (!field.parent) return field.options;
  return field.optionsByParent.find((group) => group.parent === values[field.parent ?? ""])?.options ?? [];
}

const shown = (field: Field, values: Values) => !field.onlyWhen || values[field.onlyWhen.field] === field.onlyWhen.value;

type Props = {
  form: Form;
  /** True while the form is being sent: its button waits. */
  busy: boolean;
  /** What is happening or what went wrong, said above the button. */
  note: string;
  onSubmit: (values: Values, photos: PickedPhoto[]) => void;
};

/** A form drawn from the site's description of it: the fields, their choices and the photos of an ad. */
export function AdForm({ form, busy, note, onSubmit }: Props) {
  const colors = useThemeColors();
  const [values, setValues] = useState<Values>(() =>
    Object.fromEntries(form.sections.flatMap((section) => section.fields.map((field) => [field.name, field.value]))),
  );
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [missing, setMissing] = useState("");
  const [picking, setPicking] = useState(false);
  const fields = form.sections.flatMap((section) => section.fields);

  function set(name: string, value: string) {
    setMissing("");
    setValues((before) => {
      const after = { ...before, [name]: value };
      // A choice made inside another one, such as a model inside its brand, does not outlive it.
      for (const field of fields) if (field.parent === name) after[field.name] = "";
      return after;
    });
  }

  function send() {
    const visible = fields.filter((field) => shown(field, values));
    const empty = visible.find((field) => field.required && !(values[field.name] ?? "").trim());
    if (empty) {
      setMissing(`Renseignez : ${empty.label}`);
      return;
    }
    onSubmit(Object.fromEntries(visible.map((field) => [field.name, values[field.name] ?? ""])), photos);
  }

  function addPhotos() {
    if (picking) return;
    setPicking(true);
    setMissing("");
    pickPhotos(form.maxPhotos - photos.length)
      .then((picked) => setPhotos((before) => [...before, ...picked].slice(0, form.maxPhotos)))
      .catch(() => setMissing("Vos photos n’ont pas pu être ouvertes. Réessayez."))
      .finally(() => setPicking(false));
  }

  function control(field: Field) {
    const value = values[field.name] ?? "";
    if (field.type === "switch") {
      return (
        <View key={field.name} style={{ minHeight: 44, flexDirection: "row", alignItems: "center", gap: space.item }}>
          <Text className="flex-1 text-[17px] text-foreground">{field.label}</Text>
          <Switch
            accessibilityLabel={field.label}
            value={value === "true"}
            onValueChange={(on) => set(field.name, on ? "true" : "false")}
            trackColor={{ true: colors.primary, false: colors.border }}
          />
        </View>
      );
    }
    const choices = field.type === "choice" ? choicesOf(field, values) : [];
    const waits = field.type === "choice" && field.parent !== null && !values[field.parent];
    const typed = field.type !== "choice" || (!waits && choices.length === 0 && field.freeText);
    return (
      <View key={field.name} style={{ gap: space.stack }}>
        <Text className="text-[15px] text-muted-foreground">{field.label}</Text>
        {typed ? (
          <Input
            accessibilityLabel={field.label}
            value={value}
            onChangeText={(text) => set(field.name, field.type === "code" ? text.toUpperCase() : text)}
            placeholder={field.placeholder}
            maxLength={field.maxLength ?? undefined}
            keyboardType={field.type === "number" ? "number-pad" : field.type === "phone" ? "phone-pad" : "default"}
            autoCapitalize={field.type === "code" ? "characters" : "sentences"}
            autoCorrect={field.type !== "code"}
            multiline={field.type === "long"}
            textAlignVertical={field.type === "long" ? "top" : "center"}
            style={field.type === "long" ? { minHeight: 130 } : undefined}
          />
        ) : (
          <FilterPill
            wide
            label={field.label}
            placeholder="Choisir"
            allLabel="Aucun choix"
            options={choices}
            value={value || null}
            onChange={(next) => set(field.name, next ?? "")}
            disabled={waits || choices.length === 0}
            hint="Faites d’abord le choix précédent"
          />
        )}
      </View>
    );
  }

  return (
    <View style={{ gap: space.group }}>
      {form.sections.map((section) => (
        <View key={section.title} style={{ gap: space.item }}>
          <Display size={22} accessibilityRole="header">
            {section.title}
          </Display>
          {section.fields.filter((field) => shown(field, values)).map(control)}
        </View>
      ))}

      {form.maxPhotos > 0 ? (
        <View style={{ gap: space.item }}>
          <Display size={22} accessibilityRole="header">
            Photos
          </Display>
          <Text className="text-[15px] text-muted-foreground">
            {photosAvailable
              ? `Jusqu’à ${form.maxPhotos} photos. La première est celle de l’annonce.`
              : "L’ajout de photos demande la dernière version de l’application. Vous pouvez envoyer l’annonce sans photo."}
          </Text>
          {photos.length > 0 ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.item }}>
              {photos.map((photo, index) => (
                <View key={photo.uri} style={{ width: THUMB }}>
                  <Image
                    source={{ uri: photo.uri }}
                    style={{ width: THUMB, height: THUMB, borderRadius: radius.control, borderWidth: hairline, borderColor: colors.border }}
                    contentFit="cover"
                    accessibilityLabel={`Photo ${index + 1}`}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Retirer la photo ${index + 1}`}
                    onPress={() => setPhotos((before) => before.filter((item) => item.uri !== photo.uri))}
                    className="active:opacity-60"
                    style={{ minHeight: 44, alignItems: "center", justifyContent: "center" }}
                  >
                    <Text className="text-[15px] text-primary">Retirer</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}
          {photosAvailable && photos.length < form.maxPhotos ? (
            <Button variant="tinted" disabled={picking || busy} onPress={addPhotos}>
              {picking ? "Ouverture de vos photos…" : photos.length > 0 ? "Ajouter d’autres photos" : "Ajouter des photos"}
            </Button>
          ) : null}
        </View>
      ) : null}

      <View style={{ gap: space.item }}>
        {missing || note ? (
          <Text className="text-[15px] text-foreground" accessibilityLiveRegion="polite">
            {missing || note}
          </Text>
        ) : null}
        <Button disabled={busy} onPress={send}>
          {busy ? "Envoi…" : form.submitLabel}
        </Button>
      </View>
    </View>
  );
}
