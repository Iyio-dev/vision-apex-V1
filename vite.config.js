import tailwindcss from "@tailwindcss/vite";
export default {
  server: { proxy: { "/api": "http://127.0.0.1:3000" } },
  plugins: [tailwindcss()],
};
