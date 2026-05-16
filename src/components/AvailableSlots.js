import React, { useState, useEffect, useCallback } from "react";
import AppointmentCard from "./AppointmentCard";
import "./AvailableSlots.css";

/**
 * Créneaux disponibles pour les patients — avec filtre par spécialité
 */
function AvailableSlots({ contract, account, refreshTrigger }) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [specialtyFilter, setSpecialtyFilter] = useState("all");
  const [specialties, setSpecialties] = useState([]);
  const [message, setMessage] = useState({ type: "", text: "" });

  // État de la modale de réservation
  const [bookingSlot, setBookingSlot] = useState(null);
  const [reasonHash, setReasonHash] = useState("CONSULT_GENERAL");

  const loadSlots = useCallback(async () => {
    if (!contract) return;
    setLoading(true);
    try {
      const slotIds = await contract.methods.getAllAvailableSlots().call();
      const detailedSlots = await Promise.all(
        slotIds.map(async (id) => {
          const appt = await contract.methods.getAppointment(Number(id)).call();
          let doctorProfile = { name: "Inconnu", specialty: "—" };
          try {
            const doc = await contract.methods.getDoctorProfile(appt.doctor).call();
            doctorProfile = { name: doc.name, specialty: doc.specialty };
          } catch { /* doctor may be revoked */ }
          return { ...appt, doctorProfile };
        })
      );

      // Trier par date (plus proche en premier)
      detailedSlots.sort((a, b) => Number(a.timestamp) - Number(b.timestamp));
      setSlots(detailedSlots);

      // Extraire les spécialités uniques
      const specs = [...new Set(detailedSlots.map((s) => s.doctorProfile.specialty))];
      setSpecialties(specs);
    } catch (err) {
      console.error("Erreur chargement créneaux:", err);
    } finally {
      setLoading(false);
    }
  }, [contract]);

  useEffect(() => {
    loadSlots();
  }, [loadSlots, refreshTrigger]);

  const handleBookClick = (appointment) => {
    setBookingSlot(appointment);
    setReasonHash("CONSULT_GENERAL");
    setMessage({ type: "", text: "" });
  };

  const confirmBooking = async () => {
    if (!bookingSlot || !contract || !account) return;
    const apptId = Number(bookingSlot.id);
    const fee = bookingSlot.fee.toString();

    setActionLoading(apptId);
    setMessage({ type: "", text: "" });

    try {
      // type:'0x0' force le mode Legacy — contourne le conflit EIP-1559 entre MetaMask et Ganache
      if (!account) throw new Error("Aucun compte MetaMask connecté.");
      await contract.methods
        .bookAppointment(apptId, reasonHash)
        .send({ from: account, value: fee, type: "0x0", gas: "250000" });

      setMessage({ type: "success", text: `RDV #${apptId} réservé avec succès !` });
      setBookingSlot(null);
      await loadSlots();
    } catch (err) {
      console.error("Erreur réservation:", err);
      setMessage({ type: "danger", text: "Erreur lors de la réservation. Vérifiez MetaMask." });
    } finally {
      setActionLoading(null);
    }
  };

  const filteredSlots = slots.filter((s) => {
    if (specialtyFilter === "all") return true;
    return s.doctorProfile.specialty === specialtyFilter;
  });

  if (loading) {
    return (
      <div className="text-center text-secondary" style={{ padding: "2rem" }}>
        <div className="loading-spinner" style={{ margin: "0 auto 1rem", width: 32, height: 32 }}></div>
        Chargement des créneaux disponibles...
      </div>
    );
  }

  return (
    <div className="available-slots fade-in">
      {/* Filtre par spécialité */}
      <div className="specialty-filter">
        <label className="form-label">🏷 Filtrer par spécialité :</label>
        <select
          className="form-select"
          value={specialtyFilter}
          onChange={(e) => setSpecialtyFilter(e.target.value)}
          style={{ maxWidth: 300 }}
        >
          <option value="all">Toutes les spécialités ({slots.length})</option>
          {specialties.map((spec) => (
            <option key={spec} value={spec}>
              {spec} ({slots.filter((s) => s.doctorProfile.specialty === spec).length})
            </option>
          ))}
        </select>
      </div>

      {/* Message feedback */}
      {message.text && (
        <div className={`alert alert-${message.type}`} style={{ marginBottom: "1rem" }}>
          {message.text}
        </div>
      )}

      {/* Modale de confirmation de réservation */}
      {bookingSlot && (
        <div className="modal-overlay" onClick={() => setBookingSlot(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>🗓️ Confirmer la réservation</h3>
            <p className="modal-subtitle">
              RDV #{Number(bookingSlot.id)} — Dr. {bookingSlot.doctorProfile.name}
              {" · "}{bookingSlot.doctorProfile.specialty}
            </p>
            <div className="form-group">
              <label className="form-label">Motif de consultation</label>
              <select
                className="form-select"
                value={reasonHash}
                onChange={(e) => setReasonHash(e.target.value)}
              >
                <option value="CONSULT_GENERAL">Consultation générale</option>
                <option value="FOLLOW_UP">Suivi médical</option>
                <option value="URGENCE">Urgence</option>
                <option value="BILAN">Bilan de santé</option>
                <option value="PRESCRIPTION">Renouvellement d'ordonnance</option>
                <option value="AUTRE">Autre</option>
              </select>
            </div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setBookingSlot(null)}>
                Annuler
              </button>
              <button
                className="btn btn-primary"
                onClick={confirmBooking}
                disabled={actionLoading === Number(bookingSlot.id)}
              >
                {actionLoading === Number(bookingSlot.id)
                  ? "Transaction en cours..."
                  : "Confirmer la réservation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Liste des créneaux */}
      {filteredSlots.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">🔍</span>
          <p>Aucun créneau disponible pour le moment.</p>
        </div>
      ) : (
        <div className="slots-grid">
          {filteredSlots.map((slot) => (
            <AppointmentCard
              key={Number(slot.id)}
              appointment={slot}
              doctorProfile={slot.doctorProfile}
              role="patient"
              onBook={handleBookClick}
              actionLoading={actionLoading}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default AvailableSlots;
