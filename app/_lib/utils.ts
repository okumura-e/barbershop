import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
export const formatCurrency = (value: number) =>
  Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    value
  )

export const getInitials = (name?: string | null) =>
  (name ?? "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join("")

// next/image só otimiza hosts listados em next.config.mjs. Para outras URLs
// (cadastradas pelo dono) a imagem é servida direto, sem quebrar a página.
export const isUnoptimizedImage = (src: string) =>
  !src.startsWith("/") && !src.startsWith("https://utfs.io/")
