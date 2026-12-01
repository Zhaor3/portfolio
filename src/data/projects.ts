export type ProjectCategory =
  | 'Robotics & Autonomous Systems'
  | 'Mechanical Design & Controls'
  | 'Software & Maker';

export type ProjectImage = {
  /** Path relative to assets/images. Run `npm run images` after adding one. */
  src: string;
  alt: string;
  /** Photos are cropped to fill fixed frames; screens are always shown whole. */
  kind: 'photo' | 'screen';
};

export type Project = {
  id: string;
  title: string;
  /** Compact name for tables, tabs, and nav. */
  short: string;
  category: ProjectCategory;
  /** Human-readable period, shown as written. */
  period: string;
  /** Year used for the index table. Omit when it is not known. */
  year?: number;
  context: string;
  description: string;
  /** What Simon specifically owned or contributed. */
  role: string;
  /** The clearest result, validation, or delivered proof. */
  outcome: string;
  tags: string[];
  /** First image is the lead. */
  images: ProjectImage[];
  /** Position on the featured stage (1 = first). Omit for index-only projects. */
  featured?: number;
  /** Marks work that is still under way. */
  status?: 'in-progress';
  /** Milestones for in-progress work, in order. */
  progress?: { label: string; state: 'done' | 'active' | 'next' }[];
  /** Only links a visitor can actually open. Never link a private repo. */
  links?: { label: string; href: string }[];
};

export const projectCategories: { name: ProjectCategory; short: string }[] = [
  { name: 'Robotics & Autonomous Systems', short: 'Robotics' },
  { name: 'Mechanical Design & Controls', short: 'Mech + Controls' },
  { name: 'Software & Maker', short: 'Software + Maker' },
];

/**
 * Order here is the order of the full index. Work that is still in progress
 * goes last.
 */
export const projects: Project[] = [
  // --- Robotics & Autonomous Systems ---
  {
    id: 'canam-brake',
    title: 'Can-Am X3 Brake Automation',
    short: 'Can-Am brake automation',
    category: 'Robotics & Autonomous Systems',
    period: 'Sep 2025 – May 2026',
    year: 2026,
    context: 'RPI · XAL Lab',
    description:
      'Brake automation for a self-driving Can-Am X3, built to support autonomous vehicle control and testing. The work covered actuation design, mechanical integration on the vehicle, and closed-loop control that stays stable under slipping conditions.',
    role: 'Actuation design, mechanical integration, and closed-loop control',
    outcome: 'Presented to Toyota Research Institute',
    tags: ['ROS 2', 'Python', 'Mechatronics', 'CAD', 'Vehicle Dynamics', 'Control Systems'],
    images: [
      {
        src: 'canam-brake/actuator-installed.jpg',
        alt: 'Linear brake actuator installed in the footwell of the Can-Am X3',
        kind: 'photo',
      },
      {
        src: 'canam-brake/actuator-closeup.jpg',
        alt: 'Close-up of the brake actuator and its 3D-printed mounts',
        kind: 'photo',
      },
      {
        src: 'canam-brake/pedal-mount.jpg',
        alt: 'Printed bracket and carbon-fiber push rod attached to the brake pedal',
        kind: 'photo',
      },
      {
        src: 'canam-brake/hero.jpg',
        alt: 'The Can-Am X3 test vehicle in the lab',
        kind: 'photo',
      },
    ],
    featured: 1,
  },
  {
    id: 'robotic-arm-4dof',
    title: '4-DOF Robotic Arm',
    short: '4-DOF robotic arm',
    category: 'Robotics & Autonomous Systems',
    period: 'Jan 2024 – Aug 2025',
    year: 2025,
    context: 'RCOS · Rensselaer Center for Open Source',
    description:
      'Designed in CAD, printed, wired, and assembled a 4-DOF arm with carbon-fiber tube links and printed joints, then integrated it onto the tracked Leaf Vacuum robot. The team’s plan pairs it with a camera for object detection and pick-and-place.',
    role: 'Mechanical design, wiring, and actuator integration',
    outcome: 'Integrated the arm with the tracked mobile platform',
    tags: ['CAD', '3D Printing', 'Arduino', 'Mechatronics'],
    images: [
      {
        src: 'robotic-arm/arm-side.jpg',
        alt: '4-DOF robotic arm with orange printed joints and carbon-fiber links',
        kind: 'photo',
      },
      {
        src: 'robotic-arm/mounted.jpg',
        alt: 'The arm mounted on the tracked robot base',
        kind: 'photo',
      },
    ],
    featured: 2,
  },
  {
    id: 'canam-wheel-speed',
    title: 'Can-Am X3 Wheel Speed Sensor',
    short: 'Can-Am wheel-speed sensor',
    category: 'Robotics & Autonomous Systems',
    period: 'Feb 2025 – Sep 2025',
    year: 2025,
    context: 'RPI · XAL Lab',
    description:
      'Encoder-based wheel-speed sensing with embedded hardware integration for vehicle data acquisition. It feeds the broader autonomy stack on the Can-Am X3 platform.',
    role: 'Sensor-system design and embedded integration',
    outcome: 'Delivered wheel-speed data to the Can-Am autonomy stack',
    tags: ['Embedded', 'Sensors', 'Data Acquisition', 'CAD'],
    images: [
      {
        src: 'canam-wheel-speed/sensor-parts.jpg',
        alt: 'Encoder ring, printed sensor mount, and cable laid out on a bench',
        kind: 'photo',
      },
      {
        src: 'canam-wheel-speed/installed.jpg',
        alt: 'Wheel-speed sensor installed at the hub of the Can-Am X3',
        kind: 'photo',
      },
    ],
  },
  {
    id: 'cycloidal-gearbox',
    title: 'Cycloidal Drive Gearbox (NEMA 17)',
    short: 'Cycloidal gearbox',
    category: 'Robotics & Autonomous Systems',
    period: 'Aug 2024 – Jan 2025',
    year: 2025,
    context: 'Personal project',
    description:
      'A cycloidal reducer for compact, high-reduction robot actuation, built around a NEMA 17 stepper. Full Siemens NX CAD, tolerance analysis, and a 3D-printed prototype for validation.',
    role: 'Mechanical design, tolerancing, and prototype validation',
    outcome: 'Built a compact high-reduction actuator prototype',
    tags: ['CAD', 'Siemens NX', 'Mechanical Design', '3D Printing'],
    images: [
      {
        src: 'cycloidal-gearbox/hero.jpg',
        alt: '3D-printed cycloidal gearbox mounted on a NEMA 17 stepper motor',
        kind: 'photo',
      },
    ],
  },

  // --- Mechanical Design & Controls ---
  {
    id: 'capstone-dispenser',
    title: 'Automated To-Go Container Dispenser',
    short: 'Container dispenser',
    category: 'Mechanical Design & Controls',
    period: 'Aug 2025 – May 2026',
    year: 2026,
    context: 'Senior Capstone · Sodexo at RPI',
    description:
      'Led the mechanical design of an automated vertical-magazine dispenser (escapement indexer, lead-screw lift, NEMA 23 stepper drive) from concept through fabrication. Built the full software stack solo: RFID student-ID authentication, real-time inventory tracking, usage analytics, email alerts, and a Python/Tkinter staff dashboard.',
    role: 'Mechanical lead and sole software developer',
    outcome: 'Delivered an end-to-end RFID dispensing and inventory prototype',
    tags: ['CAD', 'Mechatronics', 'Python', 'RFID', 'Capstone'],
    images: [
      {
        src: 'capstone-dispenser/dashboard.png',
        alt: 'RFID box-tracking dashboard with inventory counts and an activity log',
        kind: 'screen',
      },
      {
        src: 'capstone-dispenser/student-dispense.png',
        alt: 'Student dispensing screen waiting for an ID scan',
        kind: 'screen',
      },
      {
        src: 'capstone-dispenser/staff-controls.png',
        alt: 'Staff controls for registering, restocking, and exporting inventory',
        kind: 'screen',
      },
      {
        src: 'capstone-dispenser/student-return.png',
        alt: 'Student return screen ready for a container scan',
        kind: 'screen',
      },
      {
        src: 'capstone-dispenser/worker-return.png',
        alt: 'Worker return screen with a manual RFID lookup',
        kind: 'screen',
      },
    ],
  },
  {
    id: 'beamng-ros2',
    title: 'BeamNG.tech + ROS 2 Vehicle Controls',
    short: 'BeamNG + ROS 2 controls',
    category: 'Mechanical Design & Controls',
    period: 'Coursework',
    context: 'RPI · MANE 4500',
    description:
      'Feedforward + PI speed control for a simulated vehicle in BeamNG.tech over ROS 2, with PlotJuggler for log analysis and controller tuning. The same stack runs a receding-horizon MPC path tracker with a live visualizer.',
    role: 'Controller implementation, tuning, and log analysis',
    outcome: 'Validated feedforward + PI control through ROS 2 logs',
    tags: ['ROS 2', 'Python', 'Control Systems', 'MPC', 'PlotJuggler'],
    images: [
      {
        src: 'beamng-ros2/sim-plotjuggler.webp',
        alt: 'BeamNG.tech simulation running beside PlotJuggler trajectory plots',
        kind: 'screen',
      },
      {
        src: 'beamng-ros2/hero.png',
        alt: 'Controller dashboard with a tracking view and error, speed, and command traces',
        kind: 'screen',
      },
      {
        src: 'beamng-ros2/mpc-horizon.png',
        alt: 'Live plot of the MPC receding horizon on an oval track',
        kind: 'screen',
      },
    ],
    featured: 3,
  },
  {
    id: 'leaf-vacuum',
    title: 'Leaf Vacuum Robot',
    short: 'Leaf Vacuum robot',
    category: 'Mechanical Design & Controls',
    period: 'Aug 2023 – Dec 2023',
    year: 2023,
    context: 'Intro to Engineering Design (IED) · Team of six',
    description:
      'A 3D-printed yard-cleaning robot with a tracked chassis, dual-motor drive, and an Arduino-controlled vacuum system, designed and built in one semester.',
    role: 'Mechanical design and fabrication on a six-person team',
    outcome: 'Named Best IED Project at RPI',
    tags: ['Siemens NX', '3D Printing', 'Arduino', 'Team Project'],
    images: [
      {
        src: 'leaf-vacuum/hero.jpg',
        alt: 'Tracked Leaf Vacuum robot with its printed intake on a workbench',
        kind: 'photo',
      },
    ],
    featured: 5,
  },
  {
    id: 'heartbeat-sensor',
    title: 'Heartbeat Sensor',
    short: 'Heartbeat sensor',
    category: 'Mechanical Design & Controls',
    period: 'Coursework',
    context: 'RPI coursework',
    description:
      'An analog circuit of amplifiers and filters that detects heartbeats in the 60–180 bpm range. Signal conditioning and noise rejection worked out from first principles.',
    role: 'Analog circuit design and signal conditioning',
    outcome: 'Detected heart rates across the 60–180 bpm design range',
    tags: ['Analog Circuits', 'Signal Processing', 'Electronics'],
    images: [
      {
        src: 'heartbeat-sensor/hero.jpg',
        alt: 'Heartbeat sensor circuit on a breadboard',
        kind: 'photo',
      },
      {
        src: 'heartbeat-sensor/top-angle.jpg',
        alt: 'Top view of the amplifier and filter stages on the breadboard',
        kind: 'photo',
      },
    ],
  },

  // --- Software & Maker ---
  {
    id: 'tokenjar',
    title: 'TokenJar: ESP32-S3 AI Usage Desk Device',
    short: 'TokenJar',
    category: 'Software & Maker',
    period: 'Apr 2026 – May 2026',
    year: 2026,
    context: 'Personal project · Open source',
    description:
      'A compact ESP32-S3 desk device that shows AI API spend and subscription usage for Anthropic and OpenAI on a 2-inch IPS display with a rotary-encoder interface. LVGL screens and encoder input run on one core while a FreeRTOS task refreshes provider data on the other, with browser-based setup through a QR-code portal, cached snapshots, automatic dimming, and over-the-air firmware updates. Built from about $8 of parts in a 3D-printable enclosure.',
    role: 'Solo: hardware integration, firmware, embedded UI, and enclosure',
    outcome: 'Open-sourced under MIT with a build guide and printable case',
    tags: ['ESP32', 'C++', 'FreeRTOS', 'LVGL', 'PlatformIO', 'REST APIs', '3D Printing'],
    images: [
      {
        src: 'tokenjar/hero.webp',
        alt: 'TokenJar product shot showing the Claude plan usage screen',
        kind: 'photo',
      },
      {
        src: 'tokenjar/product-angle.png',
        alt: 'TokenJar product shot from an angle, with the rotary encoder on the right',
        kind: 'photo',
      },
      {
        src: 'tokenjar/screen-plan.png',
        alt: 'Subscription screen: five-hour session and weekly limit usage',
        kind: 'screen',
      },
      {
        src: 'tokenjar/screen-claude.png',
        alt: 'Claude API spend screen with a sparkline and daily budget bar',
        kind: 'screen',
      },
      {
        src: 'tokenjar/screen-openai.png',
        alt: 'OpenAI API spend screen with a sparkline and daily budget bar',
        kind: 'screen',
      },
    ],
    featured: 4,
    links: [{ label: 'GitHub', href: 'https://github.com/Zhaor3/tokenjar' }],
  },
  {
    id: 'voron-3d-printers',
    title: 'Voron 3D Printer Builds',
    short: 'Voron printer builds',
    category: 'Software & Maker',
    period: 'Sep 2023 – Present',
    year: 2023,
    context: 'Personal project',
    description:
      'Self-assembled two Vorons from scratch for high-speed, high-quality printing. Customized G-code, upgraded a Voron 2.4 with a carbon-fiber gantry and metal components, and designed custom camera and LED mounts in CAD.',
    role: 'Assembly, tuning, upgrades, and custom CAD',
    outcome: 'Built and customized two high-speed Voron printers',
    tags: ['3D Printing', 'G-code', 'CAD', 'Hardware'],
    images: [
      {
        src: 'voron/voron-2.jpg',
        alt: 'Voron printer with red printed parts on a desk',
        kind: 'photo',
      },
      {
        src: 'voron/voron-3.jpg',
        alt: 'Electronics bay of a Voron printer with the wiring exposed',
        kind: 'photo',
      },
      {
        src: 'voron/voron-1.jpg',
        alt: 'Voron 2.4 frame during assembly',
        kind: 'photo',
      },
    ],
  },
  {
    id: 'geoagent',
    title: 'GeoAgent: Image Geolocation Pipeline',
    short: 'GeoAgent',
    category: 'Software & Maker',
    period: 'Apr 2026',
    year: 2026,
    context: 'Personal project · AI / Vision',
    description:
      'A Python agent that estimates where a photo was taken. It runs a six-stage pipeline: EXIF extraction, two-pass visual analysis, hypothesis generation, self-verification, external checks through Google Places, reverse geocoding and web search, and final confidence scoring. It runs from a command-line tool or a Telegram bot, with a quick vision-only mode and a slower, fully verified mode.',
    role: 'Pipeline architecture, implementation, and bot integration',
    outcome: 'Six verification stages behind one CLI and Telegram workflow',
    tags: ['Python', 'LLM Agents', 'Vision', 'Telegram Bot'],
    images: [
      {
        src: 'geoagent/pipeline.png',
        alt: 'Diagram of the six-stage analysis pipeline',
        kind: 'screen',
      },
      {
        src: 'geoagent/cli-demo.png',
        alt: 'Interface demo: a command-line run that places a photo in Shibuya, Tokyo',
        kind: 'screen',
      },
      {
        src: 'geoagent/telegram-bot-demo.png',
        alt: 'Interface demo: the Telegram bot returning a location estimate',
        kind: 'screen',
      },
    ],
  },
  {
    id: 'daytradeagents',
    title: 'DayTradeAgents: Multi-Agent LLM Framework',
    short: 'DayTradeAgents',
    category: 'Software & Maker',
    period: 'Apr 2026',
    year: 2026,
    context: 'Personal project · AI / System design',
    description:
      'A trading-research framework in which 11 specialized LLM agents debate, challenge, and stress-test every idea through a six-phase pipeline: data, analyst team, bull/bear debate, trader, risk stress-test, and portfolio manager. It delivers a research dashboard and chart to Telegram. A research tool; it places no orders.',
    role: 'System architecture and implementation',
    outcome: 'An 11-agent, six-phase research workflow with Telegram delivery',
    tags: ['Python', 'LLM Agents', 'Multi-Agent', 'Telegram Bot'],
    images: [
      {
        src: 'daytradeagents/chart_preview.png',
        alt: 'Generated candlestick chart with indicators and a projected range',
        kind: 'screen',
      },
      {
        src: 'daytradeagents/banner.png',
        alt: 'DayTradeAgents banner summarizing the agent pipeline',
        kind: 'screen',
      },
      {
        src: 'daytradeagents/telegram_demo.png',
        alt: 'The full research dashboard as delivered in Telegram',
        kind: 'screen',
      },
    ],
    featured: 6,
  },

  // --- In progress (keep last) ---
  {
    id: 'wheel-legged-biped',
    title: 'Wheel-Legged Biped: LQR Balance Control',
    short: 'Wheel-legged biped',
    category: 'Robotics & Autonomous Systems',
    period: 'Oct 2026 – Present',
    year: 2026,
    context: 'Personal project · In progress',
    description:
      'Replacing the stock balance controller on a 322 g wheel-legged robot kit (NavBot EN01: ESP32, two BLDC wheels under SimpleFOC, servo-driven four-bar legs) with a model-based one. A height-scheduled LQR with input-delay compensation runs at 500 Hz, its gains generated by a Python design toolchain, and the same controller code is exercised in planar, 3D lateral, and MuJoCo firmware-in-the-loop simulations.',
    role: 'System direction, verification strategy, and hardware bring-up, developed with an AI-agent engineering workflow',
    outcome: 'Verified in simulation and host tests. First balance on hardware is the next milestone',
    tags: ['LQR', 'Control Systems', 'C++', 'ESP32', 'SimpleFOC', 'MuJoCo', 'Python'],
    images: [
      {
        src: 'biped/sim-balance.png',
        alt: 'MuJoCo firmware-in-the-loop simulation of the robot balancing, with live telemetry plots. Nominal model, not yet validated on hardware',
        kind: 'screen',
      },
      {
        src: 'biped/sim-model.png',
        alt: 'Simulation model of the wheel-legged robot at full leg extension',
        kind: 'screen',
      },
      {
        src: 'biped/lqr-bode.png',
        alt: 'Bode plot of the balance loop at three leg heights (model result)',
        kind: 'screen',
      },
      {
        src: 'biped/push-recovery.png',
        alt: 'Simulated push recovery at two leg heights (model result)',
        kind: 'screen',
      },
    ],
    status: 'in-progress',
    progress: [
      { label: 'LQR design passes all 14 acceptance checks on the nominal model', state: 'done' },
      { label: 'Controller core covered by 32 host-test programs', state: 'done' },
      { label: 'Unmodified firmware balances and drives a MuJoCo model', state: 'done' },
      { label: 'Hardware bring-up: IMU and control-loop timing', state: 'active' },
      { label: 'First balance on the real robot', state: 'next' },
      { label: 'Measure plant parameters and re-tune', state: 'next' },
    ],
  },
];

export const featuredProjects = projects
  .filter((p) => p.featured !== undefined)
  .sort((a, b) => (a.featured ?? 0) - (b.featured ?? 0));

export function projectById(id: string) {
  return projects.find((p) => p.id === id);
}

/** Two-digit index of a project in the full list, e.g. "07". */
export function projectNumber(id: string) {
  const i = projects.findIndex((p) => p.id === id);
  return String(i + 1).padStart(2, '0');
}
