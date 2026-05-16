import React, { useState } from "react";
import { ethToWei } from "../utils/web3Utils";
import "./CreateSlotForm.css";

/**
 * Formulaire de création de créneau de consultation (médecin)
 */
function CreateSlotForm({ contract, account, onSlotCreated }) {
  const [date, setDate] = useState("");
  const [duration, setDuration] = useState("30");
  const [fee, setFee] = useState("");
  const [isFree, setIsFree] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!contract || !account) return;

    if (!date) {
      setMessage({ type: "danger", text: "Veuillez sélectionner une date et heure." });
      return;
    }

    const timestamp = Math.floor(new Date(date).getTime() / 1000);
    if (timestamp <= Math.floor(Date.now() / 1000)) {
      setMessage({ type: "danger", text: "Le créneau doit être dans le futur." });
      return;
    }

    if (!isFree && (!fee || parseFloat(fee) < 0)) {
      setMessage({ type: "danger", text: "Veuillez entrer un prix valide." });
      return;
    }

    const feeWei = isFree ? "0" : ethToWei(fee || "0");

    setSubmitting(true);
    setMessage({ type: "", text: "" });

    try {
      // type:'0x0' force le mode Legacy — contourne le conflit EIP-1559 entre MetaMask et Ganache
      if (!account) throw new Error("Aucun compte MetaMask connecté.");
      await contract.methods
        .createSlot(timestamp, Number(duration), feeWei)
        .send({ from: account, type: "0x0", gas: "300000" });

      setMessage({ type: "success", text: "✅ Créneau créé avec succès !" });
      setDate("");
      setFee("");
      if (onSlotCreated) onSlotCreated();
    } catch (err) {
      console.error("Erreur création créneau:", err);
      setMessage({ type: "danger", text: "Erreur lors de la création. Vérifiez MetaMask." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="create-slot-form fade-in">
      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">📅 Date et heure</label>
            <input
              type="datetime-local"
              className="form-input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              disabled={submitting}
            />
          </div>
          <div className="form-group">
            <label className="form-label">⏱ Durée</label>
            <select
              className="form-select"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              disabled={submitting}
            >
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">1 heure</option>
              <option value="90">1h30</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">💰 Tarification</label>
          <div className="fee-toggle">
            <label className={`fee-option ${isFree ? "selected" : ""}`}>
              <input type="radio" checked={isFree} onChange={() => setIsFree(true)} disabled={submitting} />
              Gratuit
            </label>
            <label className={`fee-option ${!isFree ? "selected" : ""}`}>
              <input type="radio" checked={!isFree} onChange={() => setIsFree(false)} disabled={submitting} />
              Payant
            </label>
          </div>
          {!isFree && (
            <input
              type="number"
              step="0.001"
              min="0"
              className="form-input"
              style={{ marginTop: "0.75rem" }}
              placeholder="Prix en ETH (ex: 0.05)"
              value={fee}
              onChange={(e) => setFee(e.target.value)}
              disabled={submitting}
            />
          )}
        </div>

        {message.text && (
          <div className={`alert alert-${message.type} mb-md`}>
            {message.text}
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
          {submitting ? "⏳ Transaction en cours..." : "Créer le créneau"}
        </button>
      </form>
    </div>
  );
}

export default CreateSlotForm;
