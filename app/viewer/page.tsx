import { Suspense } from "react";
import { Viewer } from "@/components/viewer";

export default function ViewerPage() {
  return <Suspense><Viewer /></Suspense>;
}
