/**
 * A member's uploaded picture, kept in this browser alone: it is read from the file here, made small, and never sent anywhere (the demo's store holds
 * only that the member chose a picture). A device without it draws the member's initials.
 */
const KEY = (id: string) => `rift-family-avatar:${id}`;
const EVENT = "rift-family-avatar";

export const readPicture = (id: string): string | null => {
  try {
    return window.localStorage.getItem(KEY(id));
  } catch {
    return null;
  }
};

export const subscribePictures = (notify: () => void) => {
  window.addEventListener(EVENT, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(EVENT, notify);
    window.removeEventListener("storage", notify);
  };
};

/** Reads an image file, crops it to a square of at most `side` pixels, and keeps it for the member. */
export async function keepPicture(id: string, file: File, side = 192): Promise<void> {
  const bitmap = await createImageBitmap(file);
  const edge = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(side, edge);
  canvas.getContext("2d")!.drawImage(bitmap, (bitmap.width - edge) / 2, (bitmap.height - edge) / 2, edge, edge, 0, 0, canvas.width, canvas.height);
  window.localStorage.setItem(KEY(id), canvas.toDataURL("image/jpeg", 0.85));
  window.dispatchEvent(new Event(EVENT));
}
