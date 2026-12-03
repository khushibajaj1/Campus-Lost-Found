export const ok = (res, data, message = 'OK', status = 200) =>
  res.status(status).json({ success: true, message, data });

export const created = (res, data, message = 'Created') => ok(res, data, message, 201);

export const paginated = (res, items, { page, limit, total }, message = 'OK') =>
  res.json({
    success: true,
    message,
    data: { items, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } },
  });
