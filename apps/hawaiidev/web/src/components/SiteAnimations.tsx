import { useEffect } from "react";
import { initSiteAnimations } from "../animations";

export default function SiteAnimations() {
  useEffect(() => initSiteAnimations(document), []);
  return null;
}
