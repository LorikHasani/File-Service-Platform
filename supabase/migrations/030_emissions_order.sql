-- ============================================================================
-- Order the Emissions services: DPF, EGR, AdBlue, OPF/GPF, Decat, then the
-- rest in their current order. Only sort_order in the Emissions category is
-- changed; names, prices and categories stay as they are.
--
-- Run in the Supabase SQL editor. Safe to run more than once. Afterwards the
-- order can still be changed per service in Admin -> Services.
-- ============================================================================

WITH emissions AS (
    SELECT s.id, s.name, s.sort_order
    FROM services s
    JOIN service_categories c ON c.id = s.category_id
    WHERE c.name ILIKE 'emission%'
),
ranked AS (
    SELECT id,
           CASE
               WHEN name ~* '\mdpf\M'               THEN 1
               WHEN name ~* '\megr\M'               THEN 2
               WHEN name ~* 'adblue|\mscr\M'        THEN 3
               WHEN name ~* '\mopf\M|\mgpf\M'       THEN 4
               WHEN name ~* 'decat|\mcat\M|catalyst' THEN 5
               ELSE 6
           END AS grp,
           sort_order,
           name
    FROM emissions
)
UPDATE services s
SET sort_order = r.new_order
FROM (
    SELECT id, ROW_NUMBER() OVER (ORDER BY grp, sort_order, name) AS new_order
    FROM ranked
) r
WHERE s.id = r.id;

-- Check: the Emissions services in their new order.
SELECT s.sort_order, s.name, s.is_active
FROM services s
JOIN service_categories c ON c.id = s.category_id
WHERE c.name ILIKE 'emission%'
ORDER BY s.sort_order;
