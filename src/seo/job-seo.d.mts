export function buildJobMeta(input: {
  title: string;
  city?: string | null;
  state?: string | null;
  brand: string;
}): { title: string; description: string };
