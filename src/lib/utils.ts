import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getDriveDirectLink(url: string): string {
  if (typeof url !== 'string') {
    return ''; // Return an empty string or a placeholder URL
  }
  const regex = /https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=)([a-zA-Z0-9_-]+)(?:\/view)?(?:\?usp=sharing)?/;
  const match = url.match(regex);

  if (match && match[1]) {
    return `https://drive.google.com/uc?export=view&id=${match[1]}`;
  }
  return url; // Return original URL if no match
}
