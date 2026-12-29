import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, Moon, Sun, type LucideIcon } from "lucide-react";
import type { WeatherCondition } from "@shared/weather";

const ICONS: Record<WeatherCondition, LucideIcon> = {
  clear: Sun,
  clouds: Cloud,
  rain: CloudRain,
  snow: CloudSnow,
  thunder: CloudLightning,
  mist: CloudFog
};

interface WeatherIconProps {
  condition: WeatherCondition;
  description: string;
  isDay?: boolean;
  className?: string;
}

export function WeatherIcon({ condition, description, isDay = true, className }: WeatherIconProps) {
  const Icon = condition === "clear" && !isDay ? Moon : ICONS[condition];
  return <Icon role="img" aria-label={description} className={className} />;
}
