-- Feedback form: allow the `pilot` kind, for stores asking about a pilot or partnership
-- (About page link, #161). Only widens the check; no rows are changed.
alter table feedback drop constraint if exists feedback_kind_check;
alter table feedback add constraint feedback_kind_check
  check (kind in ('idea', 'bug', 'question', 'pilot'));
