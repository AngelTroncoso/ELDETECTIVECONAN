/**
 * Subida opcional de archivos MP4 a Alibaba Cloud OSS.
 * Solo se ejecuta cuando OSS_ENABLED=true.
 */

export interface OSSUploadResult {
  url: string;
  key: string;
}

/**
 * Sube un buffer de video MP4 a Alibaba Cloud OSS.
 * Requiere: OSS_ENABLED=true, OSS_REGION, OSS_BUCKET,
 *           OSS_ACCESS_KEY_ID, OSS_ACCESS_KEY_SECRET, OSS_ENDPOINT.
 */
export async function subirVideoOSS(
  buffer: Buffer,
  nombreArchivo: string
): Promise<OSSUploadResult | null> {
  if (process.env.OSS_ENABLED !== "true") return null;

  const region = process.env.OSS_REGION!;
  const bucket = process.env.OSS_BUCKET!;
  const accessKeyId = process.env.OSS_ACCESS_KEY_ID!;
  const accessKeySecret = process.env.OSS_ACCESS_KEY_SECRET!;
  const endpoint =
    process.env.OSS_ENDPOINT ?? `https://${bucket}.${region}.aliyuncs.com`;

  if (!bucket || !accessKeyId || !accessKeySecret) {
    console.warn("[OSS] Variables de entorno incompletas. Saltando subida.");
    return null;
  }

  const key = `conan-detective/videos/${Date.now()}-${nombreArchivo}`;
  const url = `${endpoint}/${key}`;

  // Firma HMAC-SHA1 simplificada para PUT object
  const date = new Date().toUTCString();
  const contentType = "video/mp4";
  const stringToSign = `PUT\n\n${contentType}\n${date}\n/${bucket}/${key}`;

  const { createHmac } = await import("crypto");
  const signature = createHmac("sha1", accessKeySecret)
    .update(stringToSign)
    .digest("base64");

  const authorization = `OSS ${accessKeyId}:${signature}`;

  const response = await fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": contentType,
      Date: date,
      Authorization: authorization,
    },
    body: new Uint8Array(buffer),
  });

  if (!response.ok) {
    console.error(
      `[OSS] Error al subir archivo: ${response.status} ${response.statusText}`
    );
    return null;
  }

  return { url, key };
}
