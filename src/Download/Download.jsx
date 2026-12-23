import { useState } from "react";
import { downloadExcel } from "../services/axios";

const DownloadButton = ({ onlyActive, onError }) => {
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const url = window.URL.createObjectURL(await downloadExcel(onlyActive));
      const link = document.createElement("a");
      link.href = url;
      link.download = "canva_data.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading the file:", error);
      onError();
    }
    setBusy(false);
  };

  return (
    <button type="button" className="btn" onClick={download} disabled={busy}>
      {busy ? "Завантажую…" : `Excel: ${onlyActive ? "активні" : "усі"}`}
    </button>
  );
};

export default DownloadButton;
