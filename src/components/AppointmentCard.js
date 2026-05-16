import React from "react";
import {
  formatTimestamp,
  formatDuration,
  formatFee,
  statusToText,
  statusToBadgeClass,
  truncateAddress,
} from "../utils/web3Utils";
import "./AppointmentCard.css";

function AppointmentCard({
  appointment,
  doctorProfile,
  role,
  onCancel,
  onComplete,
  onBook,
  actionLoading,
}) {
  const status = Number(appointment.status);
  const apptId = Number(appointment.id);
  const isFuture = Number(appointment.timestamp) > Math.floor(Date.now() / 1000);
  const isLoading = actionLoading === apptId;
  const patientEmpty =
    !appointment.patient ||
    appointment.patient === "0x0000000000000000000000000000000000000000";

  // Correspondance motif → libellé lisible
  const reasonLabels = {
    CONSULT_GENERAL: "Consultation générale",
    FOLLOW_UP:       "Suivi médical",
    URGENCE:         "Urgence",
    BILAN:           "Bilan de santé",
    PRESCRIPTION:    "Renouvellement d'ordonnance",
    AUTRE:           "Autre",
  };

  return (
    <div className={`appointment-card status-${status}`}>
      {/* En-tête */}
      <div className="appt-header">
        <span className={`badge ${statusToBadgeClass(status)}`}>
          {statusToText(status)}
        </span>
        <span className="appt-id">#{apptId}</span>
      </div>

      {/* Détails */}
      <div className="appt-body">
        <div className="appt-detail">
          <span className="appt-label">Date</span>
          <span className="appt-value">{formatTimestamp(appointment.timestamp)}</span>
        </div>
        <div className="appt-detail">
          <span className="appt-label">Durée</span>
          <span className="appt-value">{formatDuration(appointment.duration)}</span>
        </div>
        <div className="appt-detail">
          <span className="appt-label">Tarif</span>
          <span className="appt-value" style={{ color: "var(--c-accent)" }}>
            {formatFee(appointment.fee)}
          </span>
        </div>

        {/* Info médecin — visible côté patient */}
        {doctorProfile && (
          <>
            <div className="appt-detail">
              <span className="appt-label">Médecin</span>
              <span className="appt-value">{doctorProfile.name}</span>
            </div>
            <div className="appt-detail">
              <span className="appt-label">Spécialité</span>
              <span className="appt-value">{doctorProfile.specialty}</span>
            </div>
          </>
        )}

        {/* Info patient — visible côté médecin si réservé */}
        {role === "doctor" && status === 1 && !patientEmpty && (
          <div className="appt-detail">
            <span className="appt-label">Patient</span>
            <span className="appt-value" style={{ fontFamily: "var(--font-mono)" }}>
              {truncateAddress(appointment.patient)}
            </span>
          </div>
        )}

        {/* Motif */}
        {appointment.reasonHash && appointment.reasonHash !== "" && (
          <div className="appt-detail">
            <span className="appt-label">Motif</span>
            <span className="appt-value">
              {reasonLabels[appointment.reasonHash] || appointment.reasonHash}
            </span>
          </div>
        )}
      </div>

      {/* Actions contextuelles */}
      <div className="appt-actions">
        {/* Médecin : annuler un créneau libre */}
        {role === "doctor" && status === 0 && onCancel && (
          <button
            className="btn btn-danger btn-sm"
            onClick={() => onCancel(apptId)}
            disabled={isLoading}
          >
            {isLoading ? "En cours..." : "Annuler le créneau"}
          </button>
        )}

        {/* Médecin : annuler + rembourser un RDV réservé */}
        {role === "doctor" && status === 1 && onCancel && (
          <button
            className="btn btn-danger btn-sm"
            onClick={() => onCancel(apptId)}
            disabled={isLoading}
          >
            {isLoading ? "En cours..." : "Annuler & rembourser"}
          </button>
        )}

        {/* Médecin : marquer comme terminé */}
        {role === "doctor" && status === 1 && onComplete && (
          <button
            className="btn btn-success btn-sm"
            onClick={() => onComplete(apptId)}
            disabled={isLoading}
          >
            {isLoading ? "En cours..." : "✓ Marquer terminé"}
          </button>
        )}

        {/* Patient : réserver */}
        {role === "patient" && status === 0 && isFuture && onBook && (
          <button
            className="btn btn-primary btn-sm"
            onClick={() => onBook(appointment)}
            disabled={isLoading}
          >
            {isLoading ? "En cours..." : "Réserver ce créneau"}
          </button>
        )}

        {/* Patient : annuler sa réservation */}
        {role === "patient" && status === 1 && isFuture && onCancel && (
          <button
            className="btn btn-danger btn-sm"
            onClick={() => onCancel(apptId)}
            disabled={isLoading}
          >
            {isLoading ? "En cours..." : "Annuler mon RDV"}
          </button>
        )}

        {/* Créneau passé non réservé */}
        {status === 0 && !isFuture && (
          <span className="text-muted text-xs">Créneau expiré</span>
        )}
      </div>
    </div>
  );
}

export default AppointmentCard;
