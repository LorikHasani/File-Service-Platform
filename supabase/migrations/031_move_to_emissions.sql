-- ============================================================================
-- Move Exhaust flaps OFF, Swirl flaps OFF, DTC OFF and TVA OFF into the
-- Emissions category, then order Emissions: DPF, EGR, AdBlue, OPF/GPF, Decat,
-- Exhaust flaps, Swirl flaps, DTC, TVA, then anything else.
-- Names and prices stay as they are. Safe to run more than once.
-- ============================================================================

UPDATE services
SET category_id = (SELECT id FROM service_categories WHERE name ILIKE 'emission%' ORDER BY sort_order LIMIT 1)
WHERE (name ~* 'exhaust\s*flap|swirl|\mdtc\M|\mtva\M')
  AND category_id <> (SELECT id FROM service_categories WHERE name ILIKE 'emission%' ORDER BY sort_order LIMIT 1);

WITH ranked AS (
    SELECT s.id, s.sort_order, s.name,
           CASE
               WHEN s.name ~* '\mdpf\M'                THEN 1
               WHEN s.name ~* '\megr\M'                THEN 2
               WHEN s.name ~* 'adblue|\mscr\M'         THEN 3
               WHEN s.name ~* '\mopf\M|\mgpf\M'        THEN 4
               WHEN s.name ~* 'decat|\mcat\M|catalyst' THEN 5
               WHEN s.name ~* 'exhaust\s*flap'         THEN 6
               WHEN s.name ~* 'swirl'                  THEN 7
               WHEN s.name ~* '\mdtc\M'                THEN 8
               WHEN s.name ~* '\mtva\M'                THEN 9
               ELSE 10
           END AS grp
    FROM services s
    JOIN service_categories c ON c.id = s.category_id
    WHERE c.name ILIKE 'emission%'
)
UPDATE services s
SET sort_order = r.new_order
FROM (SELECT id, ROW_NUMBER() OVER (ORDER BY grp, sort_order, name) AS new_order FROM ranked) r
WHERE s.id = r.id;

-- Check: the Emissions services in their new order.
SELECT s.sort_order, s.name, s.is_active
FROM services s
JOIN service_categories c ON c.id = s.category_id
WHERE c.name ILIKE 'emission%'
ORDER BY s.sort_order;
