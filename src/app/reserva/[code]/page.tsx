import { ReservationStatusClient } from "./ReservationStatusClient";

export function generateStaticParams() {
  return [{ code: "demo" }];
}

export default function ReservationStatusPage() {
  return <ReservationStatusClient />;
}
