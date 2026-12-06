import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

import type { SubjectTone } from "../theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

// The symbol shown before a subject heading, and in its documents group.
export const subjectIcons: Record<SubjectTone, IconName> = {
  physics: "magnet",
  chemistry: "flask",
  maths: "calculator",
  biology: "leaf",
  computing: "code-slash",
  custom: "document-text",
};
