export type Experience = {
  id: string;
  role: string;
  /** Full name of the employer, lab, or team. */
  company: string;
  /** Short name, set as the headline of the entry. */
  org: string;
  /** Drives the counts in the About section. */
  kind: 'internship' | 'research' | 'team';
  /** The one line a skimmer should take away. */
  highlight: string;
  location?: string;
  /** Human-readable period, shown as written. */
  date: string;
  /** 'YYYY-MM'. Drives the bars on the time axis. */
  start: string;
  /** 'YYYY-MM' of the last month worked, or null while the role is current. */
  end: string | null;
  summary: string;
  details?: string[];
  skills?: string[];
};

// Newest start date first.
export const experience: Experience[] = [
  {
    id: 'igmr',
    role: 'Graduate Researcher, Medical Robotics',
    company: 'Image-Guided Medical Robotics (IGMR) Lab · University of Michigan',
    org: 'University of Michigan · IGMR Lab',
    kind: 'research',
    highlight:
      'Designing a cable-driven micro-grasper for use under OCT imaging.',
    location: 'Ann Arbor, MI',
    date: 'Sep 2026 – Present',
    start: '2026-09',
    end: null,
    summary:
      'Directed-study research (ROB 590) in a medical robotics lab: designing a compact cable-driven micro-grasper for use under optical coherence tomography (OCT) imaging, and building simulation and analysis tools for a dual-arm robot platform.',
    details: [
      'Designing a two-jaw cable-driven grasper and a compact two-motor drive unit in Siemens NX and parametric CAD, sizing actuators and cable pretension by calculation and checking jaw stresses with FEA.',
      'Built an interactive browser-based 3D simulator of the instrument’s cable kinematics, assembly sequence, and a modeled motor-control loop.',
      'Developed workspace analysis and game-controller teleoperation software in Python for a two-robot simulation, backed by automated tests.',
    ],
    skills: [
      'Siemens NX',
      'CAD',
      'Python',
      'FEA',
      'Cable-Driven Mechanisms',
      'Robot Kinematics',
      'Teleoperation',
    ],
  },
  {
    id: 'stella',
    role: 'Robotics Engineering Intern, Dexterous Hand R&D',
    company: 'Stella Robotics',
    org: 'Stella Robotics',
    kind: 'internship',
    highlight:
      'Sole structural designer of a 3-DoF tendon-routed wrist for a humanoid hand.',
    location: 'Remote',
    date: 'Jul 2026 – Aug 2026',
    start: '2026-07',
    end: '2026-08',
    summary:
      'Sole structural designer of a hollow-bore, tendon-routed 3-DoF robotic wrist for a humanoid dexterous hand, combining 2-DoF wrist pitch/yaw with a wrist-linked thumb-adduction axis for high thumb force in a compact package.',
    details: [
      'Designed the central tendon pass-through (routing paths, guides, and anchors) to keep cables pinch-free with stable tension, verifying clearance and interference across the full range of motion.',
      'Quantified tendon-length change versus wrist pose through multi-pose motion simulation and mechanics calculations.',
      'Delivered complete 3D CAD, 2D production drawings, and a simulation report within a five-week cycle.',
    ],
    skills: [
      'Mechanical Design',
      'CAD',
      'Motion Simulation',
      'Engineering Drawings',
      'Tendon-Driven Mechanisms',
    ],
  },
  {
    id: 'tesla',
    role: 'Engineering Department Intern',
    company: 'Tesla',
    org: 'Tesla',
    kind: 'internship',
    highlight:
      'Redesigned the Model 3 battery coolant manifold and validated it in thermal simulation.',
    location: 'Remote (China)',
    date: 'Jul 2025 – Aug 2025',
    start: '2025-07',
    end: '2025-08',
    summary:
      'Reverse-engineered the Model 3 battery-pack coolant distribution manifold and produced CAD redesigns, plus an integrated mounting bracket for autonomous-driving sensors.',
    details: [
      'Analyzed the manufacturing process and potential failure modes and delivered an optimization assessment report.',
      'Created refined 3D CAD models of the coolant manifold for better thermal dissipation, with design documentation and renderings.',
      'Ran simulation analysis on the improved manifold to validate thermal performance.',
      'Designed an integrated mounting bracket and cover for autonomous-driving sensors with a focus on manufacturability and assembly efficiency.',
    ],
    skills: ['Siemens NX', 'CAD', 'Thermal Simulation', 'DFM / DFA'],
  },
  {
    id: 'xal',
    role: 'Undergraduate Researcher, Autonomous Vehicles',
    company: 'XAL Research Lab · Rensselaer Polytechnic Institute',
    org: 'RPI · XAL Lab',
    kind: 'research',
    highlight:
      'Built braking, steering, and wheel-speed systems for a self-driving Can-Am X3. Presented to Toyota Research Institute.',
    location: 'Troy, NY',
    date: 'Feb 2025 – May 2026',
    start: '2025-02',
    end: '2026-05',
    summary:
      'Developed autonomous braking, steering, and wheel-speed sensing systems for a self-driving Can-Am X3, focused on stable control under slipping conditions. Presented the work to Toyota Research Institute.',
    details: [
      'Built brake-automation, steering, and encoder-based wheel-speed sensing subsystems using ROS 2 and Python.',
      'Modeled vehicle dynamics and tuned control strategies in MATLAB and Simulink.',
      'Designed and 3D-printed custom actuator and sensor mounts for the autonomy retrofit.',
    ],
    skills: [
      'ROS 2',
      'Python',
      'MATLAB',
      'Simulink',
      'Vehicle Dynamics',
      'Control Systems',
      'Rapid Prototyping',
    ],
  },
  {
    id: 'rsas',
    role: 'Shop Manager',
    company: 'Rensselaer Student Auto Shop (RSAS)',
    org: 'Rensselaer Student Auto Shop',
    kind: 'team',
    highlight:
      'Ran weekly operations of the student auto shop for four years.',
    location: 'Troy, NY',
    date: 'Sep 2022 – May 2026',
    start: '2022-09',
    end: '2026-05',
    summary:
      'Ran weekly operations for a student-run auto shop and gave hands-on support for student vehicle work.',
    details: [
      'Kept a safe, organized shop for students doing maintenance, modification, and repair.',
      'Provided hands-on technical support across a wide range of vehicle systems.',
    ],
    skills: ['Vehicle Maintenance', 'Leadership'],
  },
  {
    id: 'fsae',
    role: 'Team Member',
    company: 'Rensselaer Motorsport (Formula SAE)',
    org: 'Rensselaer Motorsport',
    kind: 'team',
    highlight:
      'Wheel-hub CAD and a battery-cooling actuator for the Formula SAE car.',
    location: 'Troy, NY',
    date: 'Sep 2022 – Dec 2025',
    start: '2022-09',
    end: '2025-12',
    summary: 'Contributed to the design and fabrication of the team’s Formula SAE race car.',
    details: [
      'Designed the CAD for the car’s wheel hubs.',
      'Helped design and develop an actuator system for battery cooling.',
    ],
    skills: ['CAD', 'Fabrication', 'Vehicle Design'],
  },
];
