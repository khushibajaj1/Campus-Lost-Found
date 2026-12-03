import { Notification } from '../models/Notification.js';

export const notify = (recipient, notificationType, message, { item, claim } = {}) =>
  Notification.create({
    recipient, notificationType, message, relatedItem: item, relatedClaim: claim,
  });

export const notifyMany = (docs) => (docs.length ? Notification.insertMany(docs) : []);
