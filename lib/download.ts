export const saveFile = (file: string, body: string | Blob) => {
  const data =
    typeof body === 'string' ? new Blob([body], { type: 'text/plain;charset=utf-8' }) : body;
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.download = file;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
