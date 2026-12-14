export async function getPostgresServiceAvailability(pool, serviceId) {
  const serviceResult = await pool.query(`
    SELECT "Name" AS name
    FROM "public"."Service"
    WHERE "ServiceId" = $1
  `, [serviceId]);
  const bookingResult = await pool.query(`
    SELECT to_char(request."ScheduledDate", 'YYYY-MM-DD') AS date,
      to_char(request."ScheduledTime", 'HH24:MI') AS time,
      COALESCE(baptism."ExtraFieldsJson"::jsonb ->> 'baptismType', 'Private') AS "baptismType",
      COUNT(*) OVER (PARTITION BY request."ScheduledDate") AS total
    FROM "public"."ServiceRequest" AS request
    LEFT JOIN "public"."BaptismRequestDetail" AS baptism
      ON baptism."ServiceRequestId" = request."ServiceRequestId"
    WHERE request."ServiceId" = $1
      AND request."ScheduledDate" IS NOT NULL
      AND request."ScheduledTime" IS NOT NULL
      AND request."Status" IN ('PendingVerification', 'PendingReview', 'Confirmed')
  `, [serviceId]);
  const blockResult = await pool.query(`
    SELECT to_char("BlockDate", 'YYYY-MM-DD') AS "blockDate",
      "BlockTime", "Reason"
    FROM "public"."BlockedSlots"
    WHERE "BlockDate" >= timezone('Asia/Manila', now())::date
      AND ("Scope" = 'All' OR ("Scope" = 'Service' AND "ServiceId" = $1))
  `, [serviceId]);

  return {
    name: serviceResult.rows[0]?.name || '',
    bookings: bookingResult.rows.map(row => ({ ...row, total: Number(row.total) })),
    blocks: blockResult.rows,
  };
}
