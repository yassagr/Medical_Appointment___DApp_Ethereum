// ============================================================
// WEB3 UTILS — Fonctions utilitaires pour l'application
// Rendez-vous Médicaux DApp
// ============================================================

import Web3 from "web3";

/**
 * Tronque une adresse Ethereum pour l'affichage
 * @param {string} address - Adresse complète (0x...)
 * @returns {string} Adresse tronquée (ex: "0x1a2B...9fCd")
 */
export function truncateAddress(address) {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

/**
 * Convertit un montant en Wei vers ETH (chaîne formatée)
 * @param {string|number|bigint} wei - Montant en Wei
 * @returns {string} Montant en ETH (ex: "0.05")
 */
export function weiToEth(wei) {
  if (!wei) return "0";
  try {
    return Web3.utils.fromWei(wei.toString(), "ether");
  } catch {
    return "0";
  }
}

/**
 * Convertit un montant en ETH vers Wei (chaîne)
 * @param {string|number} eth - Montant en ETH
 * @returns {string} Montant en Wei
 */
export function ethToWei(eth) {
  if (!eth) return "0";
  try {
    return Web3.utils.toWei(eth.toString(), "ether");
  } catch {
    return "0";
  }
}

/**
 * Formate un timestamp UNIX en date lisible (format français)
 * @param {number|string|bigint} timestamp - Timestamp UNIX en secondes
 * @returns {string} Date formatée (ex: "15 mai 2026 à 14:30")
 */
export function formatTimestamp(timestamp) {
  if (!timestamp) return "—";
  const ts = Number(timestamp);
  if (ts === 0) return "—";

  const date = new Date(ts * 1000);

  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Formate un timestamp en date courte
 * @param {number|string|bigint} timestamp - Timestamp UNIX en secondes
 * @returns {string} Date courte (ex: "15/05/2026")
 */
export function formatDateShort(timestamp) {
  if (!timestamp) return "—";
  const ts = Number(timestamp);
  if (ts === 0) return "—";

  const date = new Date(ts * 1000);
  return date.toLocaleDateString("fr-FR");
}

/**
 * Formate une durée en minutes en texte lisible
 * @param {number|string|bigint} minutes - Durée en minutes
 * @returns {string} Durée formatée (ex: "45 min", "1h30")
 */
export function formatDuration(minutes) {
  const mins = Number(minutes);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h${m.toString().padStart(2, "0")}` : `${h}h`;
}

/**
 * Convertit le statut numérique en texte français
 * @param {number|string|bigint} status - Statut du rendez-vous (0-3)
 * @returns {string} Texte du statut
 */
export function statusToText(status) {
  const statusMap = {
    0: "Disponible",
    1: "Réservé",
    2: "Terminé",
    3: "Annulé",
  };
  return statusMap[Number(status)] || "Inconnu";
}

/**
 * Retourne la classe CSS du badge correspondant au statut
 * @param {number|string|bigint} status - Statut du rendez-vous (0-3)
 * @returns {string} Classe CSS du badge
 */
export function statusToBadgeClass(status) {
  const classMap = {
    0: "badge-available",
    1: "badge-booked",
    2: "badge-completed",
    3: "badge-cancelled",
  };
  return classMap[Number(status)] || "";
}

/**
 * Retourne l'emoji correspondant au statut
 * @param {number|string|bigint} status - Statut du rendez-vous (0-3)
 * @returns {string} Emoji
 */
export function statusToEmoji(status) {
  const emojiMap = {
    0: "🟢",
    1: "🔵",
    2: "✅",
    3: "🔴",
  };
  return emojiMap[Number(status)] || "⚪";
}

/**
 * Vérifie si une adresse Ethereum est valide
 * @param {string} address - Adresse à vérifier
 * @returns {boolean} true si valide
 */
export function isValidAddress(address) {
  return Web3.utils.isAddress(address);
}

/**
 * Vérifie si un timestamp est dans le futur
 * @param {number|string|bigint} timestamp - Timestamp UNIX en secondes
 * @returns {boolean} true si le timestamp est futur
 */
export function isFutureTimestamp(timestamp) {
  return Number(timestamp) > Math.floor(Date.now() / 1000);
}

/**
 * Convertit une date locale (input datetime-local) en timestamp UNIX
 * @param {string} dateTimeLocalValue - Valeur d'un input datetime-local
 * @returns {number} Timestamp UNIX en secondes
 */
export function dateInputToTimestamp(dateTimeLocalValue) {
  if (!dateTimeLocalValue) return 0;
  return Math.floor(new Date(dateTimeLocalValue).getTime() / 1000);
}

/**
 * Convertit un timestamp UNIX en valeur pour un input datetime-local
 * @param {number} timestamp - Timestamp UNIX en secondes
 * @returns {string} Valeur compatible avec input datetime-local
 */
export function timestampToDateInput(timestamp) {
  if (!timestamp) return "";
  const date = new Date(Number(timestamp) * 1000);
  // Format: YYYY-MM-DDThh:mm
  const pad = (n) => n.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Formate le prix d'un rendez-vous pour l'affichage
 * @param {string|number|bigint} feeWei - Prix en Wei
 * @returns {string} Prix formaté (ex: "0.05 ETH" ou "Gratuit")
 */
export function formatFee(feeWei) {
  const fee = Number(feeWei || 0);
  if (fee === 0) return "Gratuit";
  return `${weiToEth(feeWei)} ETH`;
}
