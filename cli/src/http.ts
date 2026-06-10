// 共享 node:https GET + gzip/deflate/br 解压（ESPN 等端点用；零依赖）。
import { request } from "node:https";
import { gunzipSync, inflateSync, brotliDecompressSync } from "node:zlib";

const UA = "Mozilla/5.0 (compatible; worldcup-pro/0.2; +personal-use)";

export function httpsGetJson(host: string, path: string, ms = 12000): Promise<any> {
  return new Promise((resolve, reject) => {
    const req = request(
      { hostname: host, path, method: "GET", headers: { "Accept-Encoding": "gzip, deflate, br", "User-Agent": UA, Accept: "application/json" } },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => {
          try {
            let buf = Buffer.concat(chunks);
            const enc = res.headers["content-encoding"];
            if (enc === "gzip") buf = gunzipSync(buf);
            else if (enc === "deflate") buf = inflateSync(buf);
            else if (enc === "br") buf = brotliDecompressSync(buf);
            const txt = buf.toString("utf8");
            resolve(txt ? JSON.parse(txt) : null);
          } catch (e) { reject(e); }
        });
      },
    );
    req.on("error", reject);
    req.setTimeout(ms, () => req.destroy(new Error("timeout")));
    req.end();
  });
}
