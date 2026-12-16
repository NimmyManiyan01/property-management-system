export const demoPortfolio = [
  {
    title: 'West Bay Terraces',
    market: 'QATAR',
    district: 'West Bay, Doha',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/8/8c/Corniche_Doha_Qatar.jpg',
    source: 'https://commons.wikimedia.org/wiki/File:Corniche_Doha_Qatar.jpg',
    credit: 'StellarD · CC BY-SA 4.0',
    license: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    title: 'Lusail Marina Exchange',
    market: 'QATAR',
    district: 'Marina District, Lusail',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/5/51/Lusail_skyline_with_the_Lusail_Marina_Iconic_Development_in_the_center.jpg',
    source: 'https://commons.wikimedia.org/wiki/File:Lusail_skyline_with_the_Lusail_Marina_Iconic_Development_in_the_center.jpg',
    credit: 'km2bp / Mapillary · CC BY-SA 4.0',
    license: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    title: 'Marina Quay Residences',
    market: 'DUBAI',
    district: 'Dubai Marina, Dubai',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/a/af/Dubai_skyline_marina.jpg',
    source: 'https://commons.wikimedia.org/wiki/File:Dubai_skyline_marina.jpg',
    credit: 'Wkjekf · CC BY 4.0',
    license: 'https://creativecommons.org/licenses/by/4.0/',
  },
  {
    title: 'Bayline Offices',
    market: 'DUBAI',
    district: 'Business Bay, Dubai',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/6/60/Dubai_skyline%2C_Dubai_UAE.jpg',
    source: 'https://commons.wikimedia.org/wiki/File:Dubai_skyline,_Dubai_UAE.jpg',
    credit: 'Stefano Vigorelli · CC BY-SA 4.0',
    license: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
] as const;

export const demoPhotos = new Map<string, string>(
  demoPortfolio.map(property => [
    `${property.market}/[Demo] ${property.title}`,
    property.photo,
  ]),
);