/** Les 24 gouvernorats tunisiens et leurs délégations (liste reprise du filtre d’Auto Plus Tunisie). */
export const GOVERNORATES: Record<string, readonly string[]> = {
  "Ariana": ["Ariana Ville","Ettadhamen","Kalaat Landlous","La Soukra","Mnihla","Raoued","Sidi Thabet"],
  "Béja": ["Amdoun","Beja Nord","Beja Sud","Goubellat","Mejez El Bab","Nefza","Teboursouk","Testour","Thibar"],
  "Ben Arous": ["Ben Arous","Bou Mhel El Bassatine","El Mourouj","Ezzahra","Fouchana","Hammam Chatt","Hammam Lif","Megrine","Mohamadia","Mornag","Nouvelle Medina","Rades"],
  "Bizerte": ["Bizerte Nord","Bizerte Sud","El Alia","Ghar El Melh","Ghezala","Jarzouna","Joumine","Mateur","Menzel Bourguiba","Menzel Jemil","Ras Jebel","Sejnane","Tinja","Utique"],
  "Gabès": ["El Hamma","El Metouia","Gabes Medina","Gabes Ouest","Gabes Sud","Ghannouche","Mareth","Matmata","Menzel Habib","Nouvelle Matmata"],
  "Gafsa": ["Belkhir","El Guettar","El Ksar","El Mdhilla","Gafsa Nord","Gafsa Sud","Metlaoui","Moulares","Redeyef","Sidi Aich","Sned"],
  "Jendouba": ["Ain Draham","Balta Bou Aouene","Bou Salem","Fernana","Ghardimaou","Jendouba","Jendouba Nord","Oued Mliz","Tabarka"],
  "Kairouan": ["Bou Hajla","Chebika","Cherarda","El Ala","Haffouz","Hajeb El Ayoun","Kairouan Nord","Kairouan Sud","Nasrallah","Oueslatia","Sbikha"],
  "Kasserine": ["El Ayoun","Ezzouhour (Kasserine)","Feriana","Foussana","Haidra","Hassi El Frid","Jediliane","Kasserine Nord","Kasserine Sud","Mejel Bel Abbes","Sbeitla","Sbiba","Thala"],
  "Kébili": ["Douz","El Faouar","Kebili Nord","Kebili Sud","Souk El Ahad"],
  "Le Kef": ["Dahmani","El Ksour","Jerissa","Kalaa El Khasba","Kalaat Sinane","Le Kef Est","Le Kef Ouest","Le Sers","Nebeur","Sakiet Sidi Youssef","Tajerouine","Touiref"],
  "Mahdia": ["Bou Merdes","Chorbane","El Jem","Hbira","Ksour Essaf","La Chebba","Mahdia","Melloulech","Ouled Chamakh","Sidi Alouene","Souassi"],
  "La Manouba": ["Borj El Amri","Douar Hicher","El Battan","Jedaida","Mannouba","Mornaguia","Oued Ellil","Tebourba"],
  "Médenine": ["Ajim","Ben Guerdane","Beni Khedache","Houmet Essouk","Medenine Nord","Medenine Sud","Midoun","Sidi Makhlouf","Zarzis"],
  "Monastir": ["Bekalta","Bembla","Beni Hassen","Jemmal","Ksar Helal","Ksibet El Mediouni","Moknine","Monastir","Ouerdanine","Sahline","Sayada Lamta Bou Hajar","Teboulba","Zeramdine"],
  "Nabeul": ["Beni Khalled","Beni Khiar","Bou Argoub","Dar Chaabane Elfehri","El Haouaria","El Mida","Grombalia","Hammam El Ghezaz","Hammamet","Kelibia","Korba","Menzel Bouzelfa","Menzel Temime","Nabeul","Soliman","Takelsa"],
  "Sfax": ["Agareb","Bir Ali Ben Khelifa","El Amra","El Hencha","Esskhira","Ghraiba","Jebeniana","Kerkenah","Mahras","Menzel Chaker","Sakiet Eddaier","Sakiet Ezzit","Sfax Est","Sfax Sud","Sfax Ville"],
  "Sidi Bouzid": ["Ben Oun","Bir El Haffey","Cebbala","Jilma","Maknassy","Menzel Bouzaiene","Mezzouna","Ouled Haffouz","Regueb","Sidi Bouzid Est","Sidi Bouzid Ouest","Souk Jedid"],
  "Siliana": ["Bargou","Bou Arada","El Aroussa","Gaafour","Kesra","Le Krib","Makthar","Rohia","Sidi Bou Rouis","Siliana Nord","Siliana Sud"],
  "Sousse": ["Akouda","Bou Ficha","Enfidha","Hammam Sousse","Hergla","Kalaa El Kebira","Kalaa Essghira","Kondar","Msaken","Sidi Bou Ali","Sidi El Heni","Sousse Jaouhara","Sousse Riadh","Sousse Ville"],
  "Tataouine": ["Bir Lahmar","Dhehiba","Ghomrassen","Remada","Smar","Tataouine Nord","Tataouine Sud"],
  "Tozeur": ["Degueche","Hezoua","Nefta","Tameghza","Tozeur"],
  "Tunis": ["Tunis","Les Berges Du Lac","Ain Zaghouan","Bab Bhar","Bab Souika","Carthage","Cite El Khadra","El Hrairia","El Kabbaria","El Kram","El Menzah","El Omrane","El Omrane Superieur","El Ouerdia","Essijoumi","Ettahrir","Ezzouhour (Tunis)","Jebel Jelloud","La Goulette","La Marsa","La Medina","Le Bardo","Sidi El Bechir","Sidi Hassine"],
  "Zaghouan": ["Bir Mcherga","El Fahs","Ennadhour","Hammam Zriba","Saouef","Zaghouan"],
};
export const GOVERNORATE_NAMES = Object.keys(GOVERNORATES);
export function delegationsOf(governorate: string): readonly string[] {
  return GOVERNORATES[governorate] ?? [];
}
