import React, { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Bentuk response /auth/login API (contoh nyata):
// { statusCode, error, message, token, refreshToken, expirationTime, nama,
//   kodeTrader, role, username, password, kdUnit, stsLogin, statusUser, userId }
// Field-nya FLAT (bukan dibungkus "user"/"data"), dan "role" berupa string
// angka (mis. "1"). Beberapa nama field alternatif tetap dicoba sebagai
// fallback jika suatu saat bentuk response berubah.
function extractRoleId(data) {
  const candidates = [data?.role, data?.roleId, data?.role_id, data?.idRole, data?.id_role, data?.kodeRole];
  for (const c of candidates) {
    if (c !== undefined && c !== null && c !== "") {
      const n = Number(c);
      if (!Number.isNaN(n)) return n;
    }
  }
  return null;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(readStoredUser);

  // Dipanggil setelah UserService().login(...) berhasil, dengan `data` =
  // response.data dari API (/auth/login), persis seperti contoh di atas.
  // `username` = isian formulir login; pelaku usaha dapat login memakai NPWP.
  function loginSuccess(data, username = "") {
    const tokenValue = data?.token || "";
    const refreshToken = data?.refreshToken || "";
    const roleId = extractRoleId(data);
    const userValue = {
      userId: data?.userId,
      username: data?.username,
      nama: data?.nama,
      role: data?.role,
      roleId,
      kodeTrader: data?.kodeTrader,
      npwp: data?.npwp || (/^[\d.\s-]+$/.test(username) && /^\d{15,16}$/.test(username.replace(/\D/g, "")) ? username.replace(/\D/g, "") : null),
      kdUnit: data?.kdUnit,
      statusUser: data?.statusUser,
      expirationTime: data?.expirationTime,
    };

    // Simpan seluruh response login apa adanya, selain token & user yang
    // sudah diringkas, supaya tidak ada informasi dari backend yang hilang.
    localStorage.setItem("loginData", JSON.stringify(data));
    localStorage.setItem("token", tokenValue);
    localStorage.setItem("refreshToken", refreshToken);
    localStorage.setItem("user", JSON.stringify(userValue));
    setToken(tokenValue);
    setUser(userValue);
  }

  function logout() {
    localStorage.removeItem("loginData");
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ token, user, roleId: user?.roleId ?? null, isAuthenticated: !!token, loginSuccess, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
