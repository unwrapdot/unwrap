
import {
  Cake,
  Heart,
  Gem,
  GraduationCap,
  type LucideIcon,
} from "lucide-react";

export type ExperienceType = {
  id: string;
  name: string;
  description: string;
  status: "available" | "coming-soon";
  href: string;
  icon: LucideIcon;
  accent: string;
  background: string;
  iconBackground: string;
  label?: string;
};

export const experienceTypes: ExperienceType[] = [
  {
    id: "birthday",
    name: "Birthday",
    description: "Create a little something unforgettable.",
    status: "available",
    href: "/create/birthday",
    icon: Cake,
    accent: "#C77B83",
    background: "#F9EEEE",
    iconBackground: "#F4DCDD",
    label: "MOST POPULAR",
  },
  {
    id: "wedding",
    name: "Wedding",
    description: "Beautiful invitations and celebrations.",
    status: "coming-soon",
    href: "/create/wedding",
    icon: Gem,
    accent: "#8B79A7",
    background: "#F2EFF7",
    iconBackground: "#E6DFF0",
  },
  {
    id: "anniversary",
    name: "Anniversary",
    description: "Celebrate the memories you've made.",
    status: "coming-soon",
    href: "/create/anniversary",
    icon: Heart,
    accent: "#BD8A69",
    background: "#F8F1EB",
    iconBackground: "#F0E1D4",
  },
  {
    id: "graduation",
    name: "Graduation",
    description: "Make their big achievement special.",
    status: "coming-soon",
    href: "/create/graduation",
    icon: GraduationCap,
    accent: "#718B7C",
    background: "#EEF3EF",
    iconBackground: "#DCE9DF",
  },
];

export const availableExperiences = experienceTypes.filter(
  (experience) => experience.status === "available"
);
