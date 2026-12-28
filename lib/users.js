import "server-only";

// Tài khoản mặc định. h = SHA-256 của mật khẩu, chỉ được dùng ở máy chủ.
//   taicv / (khối kinh doanh password) — Admin
//   diem  / (diễm password)            — Admin
export const USERS = [
  { u: "taicv", h: "8eaafecbd8d4112803cb1be81f88f594ac9998db453cca160edd65feda5f9fef", name: "Khối Kinh doanh", role: "Admin · Khối Kinh doanh", ini: "KD" },
  { u: "diem", h: "7c1feddbaf5b920e7222c48b2c387e30799769e55628dfc6a58127b157eb9310", name: "Diễm", role: "Admin · Phòng Kinh doanh", ini: "D" },
  { u: "anhvq", h: "01fc14329be86bb303fc5a8fa2d7c3646f287bbcf1bc2d8b9245390dcc7e3465", name: "Vũ Quốc Anh", role: "Giám đốc điều hành", ini: "VA" },
  { u: "kimanh", h: "01fc14329be86bb303fc5a8fa2d7c3646f287bbcf1bc2d8b9245390dcc7e3465", name: "Kim Anh", role: "Phó Giám đốc", ini: "KA" },
  { u: "sinh", h: "b3ff1ced7e84c1c0b402362bf543795e6a6183e913e0371fd6c74a9cef204c75", name: "Lâm Sinh", role: "BDM", ini: "LS" },
  { u: "hang", h: "7f359800c2bce7e8db0dab7ed412796ef4ea69d6958deacb3485a6ba66abe08e", name: "Thúy Hằng", role: "BDM", ini: "TH" },
  { u: "nhan", h: "78636122645372e229378e17c1a9f3a009a130db14a915762f03dd4a2a629057", name: "Anh Nhàn", role: "Admin", ini: "AN" },
  { u: "tuan", h: "dfc912ace02180097be0332a9f1478c7ad0573d3cb2ea6e480cf15f69e510d31", name: "Mạnh Tuấn", role: "BDM", ini: "MT" },
  { u: "tuyet", h: "200f528e2c19449c8f5dd9477a19f94f4233a4c632932cb2ab84fbf325921114", name: "Tuyết", role: "BDM", ini: "T" },
  { u: "haibui", h: "e9e4acd5bc6e472e5e86f2258d1bb5274007f8e94bc2d1be2ac5db19e37687e1", name: "Hải Bùi", role: "Head of Legal", ini: "HB" },
];
export const ADMIN_USERS = ["taicv", "diem", "nhan"];

export const RESTRICTED_USERS = {
  haibui: ["/", "/forex", "/stock"],
};
