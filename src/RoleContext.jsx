import React, { createContext, useContext, useState } from "react";

export const ROLES = [
  { value: "UPI / Pelaku Usaha", label: "UPI / Pelaku Usaha" },
  { value: "Verifikator", label: "Verifikator (Tim Kerja)" },
  { value: "Tim Kerja", label: "Tim Kerja" },
  { value: "Ketua Tim Kerja", label: "Ketua Tim Kerja" },
  { value: "Kepala Pusat", label: "Kepala Pusat" },
  { value: "Admin / Tim Kerja", label: "Admin / Tim Kerja" },
  { value: "Kepala BPPMHKP", label: "Kepala BPPMHKP" },
];

const RoleContext = createContext(null);

export function RoleProvider({ children }) {
  const [role, setRole] = useState(ROLES[0].value);
  return <RoleContext.Provider value={{ role, setRole }}>{children}</RoleContext.Provider>;
}

export function useRole() {
  return useContext(RoleContext);
}
