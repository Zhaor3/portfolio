import { experience } from './experience';
import { projects } from './projects';

export type Skill = {
  name: string;
  /**
   * Tags (from projects.ts `tags` and experience.ts `skills`) that count as
   * evidence for this skill. Defaults to the skill's own name.
   */
  match?: string[];
};

export type SkillGroup = { title: string; items: Skill[] };

export const skillGroups: SkillGroup[] = [
  {
    title: 'Software',
    items: [
      { name: 'Python' },
      { name: 'C++' },
      { name: 'MATLAB / Simulink', match: ['MATLAB', 'Simulink'] },
      { name: 'ROS 2' },
      { name: 'LLM & agent APIs', match: ['LLM Agents', 'Multi-Agent'] },
      { name: 'TypeScript / React' },
      { name: 'Git · Linux' },
    ],
  },
  {
    title: 'Robotics & Controls',
    items: [
      { name: 'Control systems', match: ['Control Systems'] },
      { name: 'MPC · LQR', match: ['MPC', 'LQR'] },
      { name: 'Vehicle dynamics', match: ['Vehicle Dynamics'] },
      { name: 'Mechatronics' },
      { name: 'Embedded (ESP32, Arduino)', match: ['ESP32', 'Arduino', 'Embedded'] },
      { name: 'Sensors & data acquisition', match: ['Sensors', 'Data Acquisition'] },
      { name: 'Robot kinematics', match: ['Robot Kinematics'] },
    ],
  },
  {
    title: 'CAD & Analysis',
    items: [
      { name: 'Siemens NX' },
      { name: 'SOLIDWORKS' },
      { name: 'CAD', match: ['CAD', 'Mechanical Design'] },
      { name: 'FEA' },
      { name: 'Thermal simulation', match: ['Thermal Simulation'] },
      { name: 'Tolerance analysis · GD&T', match: ['Engineering Drawings'] },
      { name: 'DFM / DFA' },
    ],
  },
  {
    title: 'Fabrication',
    items: [
      { name: '3D printing', match: ['3D Printing'] },
      { name: 'Rapid prototyping', match: ['Rapid Prototyping'] },
      { name: 'CNC machining' },
      { name: 'Mill & lathe' },
      { name: 'Welding' },
    ],
  },
];

/**
 * How many projects and roles on this site are tagged with a skill. Shown
 * next to the skill as real evidence; zero means "no count", not "no skill".
 */
export function skillCount(skill: Skill): number {
  const wanted = new Set((skill.match ?? [skill.name]).map((s) => s.toLowerCase()));
  const hit = (tags: readonly string[] | undefined) =>
    (tags ?? []).some((tag) => wanted.has(tag.toLowerCase()));
  return (
    projects.filter((p) => hit(p.tags)).length + experience.filter((e) => hit(e.skills)).length
  );
}
