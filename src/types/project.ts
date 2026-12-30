import type { ProjectColor } from '../constants/projectColors';

export type Project = {
  id: string;
  name: string;
  color?: ProjectColor;
  active: boolean;
  createdAt: string;
};
