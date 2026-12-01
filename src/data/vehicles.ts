import type { ProjectImage } from './projects';

export type Vehicle = {
  id: string;
  name: string;
  /** Model year, used for the section's real-data readout. */
  modelYear: number;
  period: string;
  notes: string;
  /** First image is the lead. */
  images: ProjectImage[];
  current?: boolean;
};

export const vehicles: Vehicle[] = [
  {
    id: 'miata-na',
    name: '1990 Mazda Miata 1.6 (NA)',
    modelYear: 1990,
    // `current: true` already prints a "Current build" label on the card.
    period: 'Ongoing',
    notes: 'Coilovers, suspension work, staged upgrades. The project car.',
    images: [
      {
        src: 'miata-na/hero.jpg',
        alt: 'White 1990 Mazda Miata with the hardtop on, parked in a lot',
        kind: 'photo',
      },
    ],
    current: true,
  },
  {
    id: 'mx5-1993',
    name: '1993 Mazda MX-5 Restoration',
    modelYear: 1993,
    period: '2023 – Present',
    notes: 'Full overhaul: disassembly, cleaning, chassis repair, and preparation for new paint.',
    images: [
      {
        src: 'mx5-1993/welding.jpg',
        alt: 'Red 1993 Mazda MX-5 arriving on a flatbed trailer',
        kind: 'photo',
      },
      {
        src: 'mx5-1993/flatbed-arrival.jpg',
        alt: 'Welding chassis repairs on the MX-5',
        kind: 'photo',
      },
    ],
  },
  {
    id: 's500-w140',
    name: '1995 Mercedes-Benz S500 (W140)',
    modelYear: 1995,
    period: '2023',
    notes: 'Restoration focused on mechanical repairs and aesthetic improvements.',
    images: [
      {
        src: 's500-w140/garage.jpg',
        alt: 'Black Mercedes-Benz W140 S500 parked in a garage',
        kind: 'photo',
      },
      {
        src: 's500-w140/driveway-front.jpg',
        alt: 'Front three-quarter view of the W140 on a driveway',
        kind: 'photo',
      },
      {
        src: 's500-w140/grille-swap.jpg',
        alt: 'The W140 mid grille swap, with a socket set on the driveway',
        kind: 'photo',
      },
    ],
  },
  {
    id: 'civic-type-r',
    name: '2017 Honda Civic Type R',
    modelYear: 2017,
    period: '2022 – 2024',
    notes: 'Performance and aesthetic modifications.',
    images: [
      {
        src: 'civic-type-r/hero.jpg',
        alt: 'Grey Honda Civic Type R on a paved driveway',
        kind: 'photo',
      },
      {
        src: 'civic-type-r/driveway-wide.jpg',
        alt: 'Wide view of the Civic Type R from above',
        kind: 'photo',
      },
    ],
  },
  {
    id: 'brz',
    name: '2013 Subaru BRZ Limited',
    modelYear: 2013,
    period: '2020 – 2023',
    notes: 'Performance and handling upgrades.',
    images: [
      {
        src: 'brz/night-garage.jpg',
        alt: 'The BRZ parked in a garage at night',
        kind: 'photo',
      },
      {
        src: 'brz/engine-bay.jpg',
        alt: 'Engine bay of the Subaru BRZ with the hood up',
        kind: 'photo',
      },
    ],
  },
];
