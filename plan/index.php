<?php
// The plan moved to its own site. This page only sends people there.
header('Cache-Control: no-store');
header('Location: https://plan.atelierx.co.in/', true, 302);
exit;
