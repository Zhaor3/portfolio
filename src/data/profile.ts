/**
 * The single source for personal facts that appear in more than one place
 * (hero, about, contact, metadata). Change them here, not in components.
 */
export const profile = {
  name: 'Ruoxiang (Simon) Zhao',
  shortName: 'Ruoxiang Zhao',
  title: 'Robotics & Mechanical Engineer',

  /** Hero headline, hand-broken into lines. */
  headline: ['Robots, built', 'from the', 'mechanism up.'],
  lead: 'Mechanical engineer and roboticist. I design the mechanism, then write the control that moves it.',

  /** One place to update when the search ends. */
  availability: {
    short: 'Open to Summer 2027 internships',
    long: 'Open to Summer 2027 internships in robotics, mechanism design, controls, and mechatronics.',
    /** The open slot drawn on the experience time axis ('YYYY-MM'). */
    start: '2027-05',
    end: '2027-08',
  },

  location: 'Ann Arbor, MI',
  now: 'M.S. Robotics · University of Michigan',
  before: 'B.S. Mechanical Engineering · RPI · Magna Cum Laude',
  workedAt: ['Stella Robotics', 'Tesla', 'RPI XAL Lab'],

  about: {
    lead: 'I work where mechanisms meet control: hardware that cannot be separated from the code that makes it useful.',
    /** What I do, in three parts. Each has a drawing in the About section. */
    pillars: [
      {
        id: 'mechanism',
        title: 'Mechanism design',
        proof: 'A tendon-routed 3-DoF wrist, a cycloidal gearbox, a cable-driven micro-grasper.',
        tools: ['Siemens NX', 'SOLIDWORKS', 'FEA', 'GD&T'],
      },
      {
        id: 'control',
        title: 'Controls',
        proof: 'Braking and steering for a self-driving Can-Am X3. MPC and LQR in simulation.',
        tools: ['ROS 2', 'Python', 'MATLAB / Simulink'],
      },
      {
        id: 'mechatronics',
        title: 'Mechatronics',
        proof: 'Wheel-speed sensing, ESP32 firmware, wiring, and parts I print or machine myself.',
        tools: ['C++', 'ESP32', 'Sensors', '3D printing'],
      },
    ],
  },

  email: 'ruoxiangzhao@gmail.com',
  phone: { label: '+1 (973) 941-0240', href: 'tel:+19739410240' },
  links: {
    github: { label: 'github.com/Zhaor3', href: 'https://github.com/Zhaor3' },
    linkedin: {
      label: 'in/ruoxiang-zhao',
      href: 'https://www.linkedin.com/in/ruoxiang-zhao-012108272',
    },
    instagram: { label: '@simonnn_z', href: 'https://www.instagram.com/simonnn_z' },
  },
  /** Site-absolute path; pass through withBase() before use. */
  resume: '/resume.pdf',

  siteUrl: 'https://zhaor3.github.io/portfolio/',
  description:
    'Ruoxiang (Simon) Zhao: M.S. Robotics student at the University of Michigan and RPI mechanical engineering graduate. Mechanism design, controls, and mechatronics.',
} as const;
