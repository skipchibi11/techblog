import net from "node:net";

/**
 * コンテナ内で E2E を実行する場合に、ブラウザから見た localhost:<port> を
 * Compose のサービス（frontend / backend）へ転送する。
 * ブラウザのオリジン（http://localhost:3000）と API の接続先（http://localhost:8000）を
 * ローカル開発環境と同一に保ち、CORS を含めて検証するため。
 *
 * E2E_PORT_FORWARDS="3000=frontend:3000,8000=backend:8000"（未設定なら何もしない）
 */
export default async function globalSetup() {
  const spec = process.env.E2E_PORT_FORWARDS;
  if (!spec) return;

  const servers = await Promise.all(
    spec.split(",").map((entry) => {
      const [localPort, target] = entry.trim().split("=");
      const [host, port] = target.split(":");
      const server = net.createServer((client) => {
        const upstream = net.connect(Number(port), host);
        client.pipe(upstream).pipe(client);
        client.on("error", () => upstream.destroy());
        upstream.on("error", () => client.destroy());
      });
      return new Promise<net.Server>((resolve, reject) => {
        server.once("error", reject);
        server.listen(Number(localPort), "127.0.0.1", () => resolve(server));
      });
    }),
  );

  return async () => {
    await Promise.all(servers.map((s) => new Promise((resolve) => s.close(resolve))));
  };
}
