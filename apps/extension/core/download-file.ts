/** Lets the browser save a file, like any download. */
export const downloadFile = (
  name: string,
  text: string,
  type: string
): void => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.download = name;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
};
