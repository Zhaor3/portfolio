export type Education = {
  id: string;
  school: string;
  degree: string;
  /** Human-readable period, shown as written. */
  date: string;
  /** 'YYYY-MM'. Drives the bars on the time axis. */
  start: string;
  /** 'YYYY-MM' of the (expected) final month. */
  end: string;
  location: string;
  status: 'current' | 'completed';
  honors?: string;
  /** One headline number for the About section. */
  stat?: { value: string; label: string; note: string };
  /** Short lines shown under the degree. */
  notes?: string[];
};

export const education: Education[] = [
  {
    id: 'umich',
    school: 'University of Michigan',
    degree: 'M.S. Robotics',
    date: 'Aug 2026 – May 2028 (expected)',
    start: '2026-08',
    end: '2028-05',
    location: 'Ann Arbor, MI',
    status: 'current',
    notes: ['Research: Image-Guided Medical Robotics Lab (ROB 590 directed study)'],
  },
  {
    id: 'rpi',
    school: 'Rensselaer Polytechnic Institute',
    degree: 'B.S. Mechanical Engineering',
    date: 'Aug 2022 – May 2026',
    start: '2022-08',
    end: '2026-05',
    location: 'Troy, NY',
    status: 'completed',
    honors: 'Magna Cum Laude · Dean’s Honor List, 8 semesters',
    stat: { value: '8', label: 'Semesters on the Dean’s Honor List', note: 'Magna Cum Laude · RPI' },
    notes: [
      'Coursework: Mechatronics, Modeling & Control of Dynamic Systems, Vehicle Dynamics, Finite Element Methods, CFD',
      'Activities: Rensselaer Motorsport (Formula SAE), Rensselaer Student Auto Shop',
    ],
  },
];
