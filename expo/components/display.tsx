import { Text, type TextProps, View } from "react-native";

import { cn } from "@/lib/utils";
import { currencySign, group } from "@/lib/format";

const DISPLAY = "BricolageGrotesque_700Bold";

/** A line in the site's display face: screen titles, item titles and prices. */
export function Display({ size = 22, className, style, ...props }: TextProps & { size?: number }) {
  return (
    <Text
      className={cn("text-foreground", className)}
      style={[{ fontFamily: DISPLAY, fontSize: size, lineHeight: Math.round(size * 1.2), letterSpacing: size >= 28 ? -0.5 : 0 }, style]}
      {...props}
    />
  );
}

/** The price plate: the amount in petrol blue with its currency set small on the same baseline. */
export function Price({ amount, currency = "TND", size = 20, prefix }: { amount: number; currency?: string; size?: number; prefix?: string }) {
  const sign = currencySign(currency);
  return (
    <View
      accessible
      accessibilityLabel={`${prefix ? `${prefix} ` : ""}${group(amount)} ${sign}`}
      style={{ flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: 4 }}
    >
      {prefix ? <Text className="text-[13px] text-muted-foreground">{prefix}</Text> : null}
      <Display size={size} className="text-price" style={{ fontVariant: ["tabular-nums"] }}>
        {group(amount)}
      </Display>
      <Text className="text-[13px] font-semibold text-price">{sign}</Text>
    </View>
  );
}
