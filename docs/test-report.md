# Test report

Generated on 2026-12-13. Both suites were run on Windows 11 with Python 3.13 and Node 24.

| Suite | Tool | Result |
|---|---|---|
| Backend (FastAPI) | pytest 9 + pytest-cov | **112 passed**, 0 failed, 93% line coverage of `app/` |
| Frontend (React) | Vitest 5 + Testing Library | **35 passed**, 0 failed (7 test files) |

Backend tests run against a real SQLite **file** (`test_ticket_booking.db`, created and deleted automatically),
not an in-memory database.

How to reproduce:

```
cd backend  && pytest -v --cov=app --cov-report=term-missing
cd frontend && npm test
```

Notes on what the numbers do and do not show:

- Uncovered backend lines are the startup hook (`main.py`), the `get_db` session helper, the admin seed command-line
  wrapper (`seed.py`, exercised by hand and via the `AuthService.create_admin` tests) and the `UnitOfWork` rollback branches.
- The "no overselling" rule is tested at three levels: the conditional `UPDATE` on its own, two requests one after the
  other, and eight truly parallel requests for three seats (each with its own database session, held at a barrier until
  all of them have read the seats as free). It was run against SQLite only.
- No frontend coverage figure is produced (no coverage plugin is installed). The frontend tests cover the
  availability rules, the event card states, the booking dialog, the category tabs, wristband dates, the demo logins, QR tickets and API error
  parsing.
- A single warning appears in the backend run: Starlette's test client recommends `httpx2` instead of `httpx`.
  It is harmless.

## Backend: `pytest -v --cov=app --cov-report=term-missing`

```text
============================= test session starts =============================
platform win32 -- Python 3.13.13, pytest-9.2.0, pluggy-1.7.0 -- backend\.venv\Scripts\python.exe
rootdir: backend
configfile: pytest.ini
testpaths: tests
plugins: anyio-4.16.0, cov-7.1.0
collecting ... collected 112 items

tests/test_auth_dependencies.py::test_missing_token_is_unauthorized PASSED [  0%]
tests/test_auth_dependencies.py::test_invalid_token_is_unauthorized PASSED [  1%]
tests/test_auth_dependencies.py::test_valid_token_resolves_the_user PASSED [  2%]
tests/test_auth_dependencies.py::test_token_for_a_deleted_user_is_unauthorized PASSED [  3%]
tests/test_auth_dependencies.py::test_regular_user_is_forbidden_from_admin_routes PASSED [  4%]
tests/test_auth_dependencies.py::test_admin_can_use_admin_routes PASSED  [  5%]
tests/test_auth_dependencies.py::test_admin_route_without_a_token_is_unauthorized PASSED [  6%]
tests/test_auth_login.py::test_login_returns_a_bearer_token_and_the_user PASSED [  7%]
tests/test_auth_login.py::test_login_token_identifies_the_user PASSED    [  8%]
tests/test_auth_login.py::test_login_ignores_email_letter_case PASSED    [  8%]
tests/test_auth_login.py::test_login_rejects_a_wrong_password PASSED     [  9%]
tests/test_auth_login.py::test_login_gives_the_same_error_for_an_unknown_email PASSED [ 10%]
tests/test_auth_login.py::test_login_rejects_missing_fields PASSED       [ 11%]
tests/test_auth_register.py::test_register_creates_user_and_never_returns_the_password PASSED [ 12%]
tests/test_auth_register.py::test_register_rejects_a_duplicate_email_with_conflict PASSED [ 13%]
tests/test_auth_register.py::test_duplicate_email_check_ignores_letter_case PASSED [ 14%]
tests/test_auth_register.py::test_email_is_stored_in_lower_case PASSED   [ 15%]
tests/test_auth_register.py::test_register_rejects_a_password_shorter_than_8_characters PASSED [ 16%]
tests/test_auth_register.py::test_register_rejects_a_password_longer_than_bcrypt_allows PASSED [ 16%]
tests/test_auth_register.py::test_register_rejects_an_invalid_email PASSED [ 17%]
tests/test_auth_register.py::test_register_rejects_a_blank_name PASSED   [ 18%]
tests/test_auth_register.py::test_register_rejects_missing_fields PASSED [ 19%]
tests/test_auth_register.py::test_register_ignores_a_role_sent_by_the_client PASSED [ 20%]
tests/test_auth_register.py::test_register_stores_a_hash_not_the_plain_password PASSED [ 21%]
tests/test_auth_service.py::test_register_reports_a_conflict_when_a_concurrent_signup_wins_the_race PASSED [ 22%]
tests/test_booking.py::test_booking_creates_a_confirmed_booking_with_the_total_price PASSED [ 23%]
tests/test_booking.py::test_booking_decreases_the_seats_available PASSED [ 24%]
tests/test_booking.py::test_booking_is_stored_against_the_logged_in_user PASSED [ 25%]
tests/test_booking.py::test_total_price_uses_the_price_at_the_time_of_booking PASSED [ 25%]
tests/test_booking.py::test_booking_every_remaining_seat_is_allowed_and_sells_the_event_out PASSED [ 26%]
tests/test_booking.py::test_invalid_ticket_counts_are_rejected_and_seats_do_not_change PASSED [ 27%]
tests/test_booking.py::test_booking_more_tickets_than_seats_available_is_rejected PASSED [ 28%]
tests/test_booking.py::test_a_sold_out_event_cannot_be_booked PASSED     [ 29%]
tests/test_booking.py::test_an_event_that_has_started_cannot_be_booked PASSED [ 30%]
tests/test_booking.py::test_booking_a_missing_event_is_not_found PASSED  [ 31%]
tests/test_booking.py::test_booking_requires_login PASSED                [ 32%]
tests/test_booking.py::test_admins_can_book_too PASSED                   [ 33%]
tests/test_booking.py::test_seat_reservation_is_atomic_and_never_oversells PASSED [ 33%]
tests/test_booking.py::test_two_users_cannot_both_book_the_last_seat PASSED [ 34%]
tests/test_booking.py::test_parallel_requests_never_oversell PASSED      [ 35%]
tests/test_booking.py::test_every_booking_gets_its_own_code PASSED       [ 36%]
tests/test_booking.py::test_a_booking_keeps_its_code_after_cancelling PASSED [ 37%]
tests/test_events_crud.py::test_every_event_endpoint_requires_a_token PASSED [ 38%]
tests/test_events_crud.py::test_regular_users_cannot_create_update_or_delete_events PASSED [ 39%]
tests/test_events_crud.py::test_admin_creates_an_event PASSED            [ 40%]
tests/test_events_crud.py::test_created_event_appears_in_the_list PASSED [ 41%]
tests/test_events_crud.py::test_creating_an_event_with_a_duplicate_code_is_rejected PASSED [ 41%]
tests/test_events_crud.py::test_event_codes_are_unique_regardless_of_letter_case PASSED [ 42%]
tests/test_events_crud.py::test_naive_start_times_are_treated_as_utc PASSED [ 43%]
tests/test_events_crud.py::test_event_validation_errors PASSED           [ 44%]
tests/test_events_crud.py::test_missing_fields_are_rejected PASSED       [ 45%]
tests/test_events_crud.py::test_list_returns_only_upcoming_events_soonest_first PASSED [ 46%]
tests/test_events_crud.py::test_event_that_has_started_disappears_from_the_list PASSED [ 47%]
tests/test_events_crud.py::test_list_is_empty_when_there_are_no_events PASSED [ 48%]
tests/test_events_crud.py::test_admin_updates_an_event PASSED            [ 49%]
tests/test_events_crud.py::test_event_can_keep_its_own_code_when_updated PASSED [ 50%]
tests/test_events_crud.py::test_updating_to_another_events_code_is_rejected PASSED [ 50%]
tests/test_events_crud.py::test_updating_a_missing_event_is_not_found PASSED [ 51%]
tests/test_events_crud.py::test_update_validates_the_body PASSED         [ 52%]
tests/test_events_crud.py::test_admin_deletes_an_event PASSED            [ 53%]
tests/test_events_crud.py::test_deleting_a_missing_event_is_not_found PASSED [ 54%]
tests/test_events_crud.py::test_an_event_with_bookings_cannot_be_deleted PASSED [ 55%]
tests/test_events_crud.py::test_deleted_event_code_can_be_reused PASSED  [ 56%]
tests/test_events_crud.py::test_losing_a_race_for_an_event_code_is_a_conflict PASSED [ 57%]
tests/test_events_crud.py::test_a_race_between_codes_differing_only_in_case_is_a_conflict PASSED [ 58%]
tests/test_events_search.py::test_search_without_filters_returns_all_upcoming_events PASSED [ 58%]
tests/test_events_search.py::test_search_by_name_is_a_case_insensitive_contains PASSED [ 59%]
tests/test_events_search.py::test_search_by_venue PASSED                 [ 60%]
tests/test_events_search.py::test_search_by_category PASSED              [ 61%]
tests/test_events_search.py::test_search_by_price_range_is_inclusive PASSED [ 62%]
tests/test_events_search.py::test_search_by_date_range_is_inclusive_of_both_days PASSED [ 63%]
tests/test_events_search.py::test_search_combines_filters_with_and PASSED [ 64%]
tests/test_events_search.py::test_search_never_returns_past_events PASSED [ 65%]
tests/test_events_search.py::test_search_treats_wildcards_literally PASSED [ 66%]
tests/test_events_search.py::test_search_rejects_invalid_filters PASSED  [ 66%]
tests/test_events_search.py::test_search_accepts_the_last_possible_end_date PASSED [ 67%]
tests/test_health.py::test_health_returns_ok PASSED                      [ 68%]
tests/test_limits.py::test_oversized_seat_counts_are_rejected_and_seats_do_not_change PASSED [ 69%]
tests/test_limits.py::test_oversized_price_filters_are_rejected PASSED   [ 70%]
tests/test_limits.py::test_oversized_ids_are_rejected PASSED             [ 71%]
tests/test_my_bookings.py::test_me_requires_login PASSED                 [ 72%]
tests/test_my_bookings.py::test_me_is_empty_for_a_new_user PASSED        [ 73%]
tests/test_my_bookings.py::test_me_lists_only_my_bookings_newest_first PASSED [ 74%]
tests/test_my_bookings.py::test_me_includes_event_details_and_booking_fields PASSED [ 75%]
tests/test_my_bookings.py::test_me_also_lists_bookings_for_events_that_already_started PASSED [ 75%]
tests/test_my_bookings.py::test_owner_cancels_a_booking_and_the_seats_come_back PASSED [ 76%]
tests/test_my_bookings.py::test_a_booking_cannot_be_cancelled_twice PASSED [ 77%]
tests/test_my_bookings.py::test_only_the_owner_can_cancel PASSED         [ 78%]
tests/test_my_bookings.py::test_even_an_admin_cannot_cancel_someone_elses_booking PASSED [ 79%]
tests/test_my_bookings.py::test_cancelling_after_the_event_started_is_rejected PASSED [ 80%]
tests/test_my_bookings.py::test_cancelling_is_still_allowed_just_before_the_event_starts PASSED [ 81%]
tests/test_my_bookings.py::test_cancelling_a_missing_booking_is_not_found PASSED [ 82%]
tests/test_my_bookings.py::test_cancel_requires_login PASSED             [ 83%]
tests/test_my_bookings.py::test_cancelled_seats_can_be_booked_again PASSED [ 83%]
tests/test_schema_upgrade.py::test_existing_bookings_are_given_codes_once PASSED [ 84%]
tests/test_seats.py::test_admin_adds_seats PASSED                        [ 85%]
tests/test_seats.py::test_adding_seats_to_a_sold_out_event_reopens_it PASSED [ 86%]
tests/test_seats.py::test_regular_users_cannot_add_seats PASSED          [ 87%]
tests/test_seats.py::test_invalid_seat_counts_are_rejected_and_seats_do_not_change PASSED [ 88%]
tests/test_seats.py::test_adding_seats_to_a_missing_event_is_not_found PASSED [ 89%]
tests/test_security.py::test_hash_is_not_the_plain_password PASSED       [ 90%]
tests/test_security.py::test_correct_password_verifies PASSED            [ 91%]
tests/test_security.py::test_wrong_password_does_not_verify PASSED       [ 91%]
tests/test_security.py::test_same_password_gets_a_different_hash_each_time PASSED [ 92%]
tests/test_security.py::test_token_round_trips_the_user_id PASSED        [ 93%]
tests/test_security.py::test_expired_token_is_rejected PASSED            [ 94%]
tests/test_security.py::test_token_signed_with_another_secret_is_rejected PASSED [ 95%]
tests/test_security.py::test_garbage_token_is_rejected PASSED            [ 96%]
tests/test_seed_admin.py::test_create_admin_makes_a_user_with_the_admin_role PASSED [ 97%]
tests/test_seed_admin.py::test_create_admin_refuses_an_email_that_is_already_registered PASSED [ 98%]
tests/test_seed_admin.py::test_demo_accounts_are_one_admin_and_one_regular_user PASSED [ 99%]
tests/test_seed_admin.py::test_seeding_the_demo_accounts_twice_changes_nothing PASSED [100%]

============================== warnings summary ===============================
.venv\Lib\site-packages\fastapi\testclient.py:1
  backend\.venv\Lib\site-packages\fastapi\testclient.py:1: StarletteDeprecationWarning: Using `httpx` with `starlette.testclient` is deprecated; install `httpx2` instead.
    from starlette.testclient import TestClient as TestClient  # noqa

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
=============================== tests coverage ================================
______________ coverage: platform win32, python 3.13.13-final-0 _______________

Name                                     Stmts   Miss  Cover   Missing
----------------------------------------------------------------------
app\__init__.py                              0      0   100%
app\config.py                                8      0   100%
app\core\__init__.py                         0      0   100%
app\core\booking_code.py                     5      0   100%
app\core\clock.py                            3      0   100%
app\core\deps.py                            40      0   100%
app\core\errors.py                          21      0   100%
app\core\security.py                        20      0   100%
app\core\unit_of_work.py                    12      3    75%   17-19
app\database.py                             14      4    71%   25-29
app\main.py                                 22      3    86%   17-19
app\models\__init__.py                       4      0   100%
app\models\booking.py                       23      0   100%
app\models\event.py                         23      0   100%
app\models\types.py                         25      3    88%   19, 21, 36
app\models\user.py                          14      0   100%
app\repositories\__init__.py                 0      0   100%
app\repositories\booking_repository.py      21      0   100%
app\repositories\event_repository.py        42      0   100%
app\repositories\user_repository.py         20      3    85%   25-27
app\routers\__init__.py                      0      0   100%
app\routers\auth.py                         12      0   100%
app\routers\bookings.py                     16      0   100%
app\routers\events.py                       27      0   100%
app\routers\params.py                        3      0   100%
app\schema_upgrade.py                       13      1    92%   15
app\schemas\__init__.py                      0      0   100%
app\schemas\booking.py                      17      0   100%
app\schemas\event.py                        60      0   100%
app\schemas\user.py                         28      0   100%
app\seed.py                                 49     27    45%   41-70, 74
app\services\__init__.py                     0      0   100%
app\services\auth_service.py                29      0   100%
app\services\booking_service.py             51      2    96%   68-69
app\services\event_service.py               63      0   100%
----------------------------------------------------------------------
TOTAL                                      685     46    93%
======================= 112 passed, 1 warning in 35.67s =======================
```

## Frontend: `npx vitest run --reporter=verbose`

```text
 RUN  v5.1.2 frontend

 ✓ src/api/errors.test.js > messageFromDetail > returns string details unchanged 9ms
 ✓ src/api/errors.test.js > messageFromDetail > formats FastAPI validation errors as "field: message" 1ms
 ✓ src/api/errors.test.js > messageFromDetail > joins several validation errors 1ms
 ✓ src/api/errors.test.js > messageFromDetail > falls back to a generic message for unknown shapes 3ms
 ✓ src/lib/eventStatus.test.js > event availability > allows booking a future event with seats left 4ms
 ✓ src/lib/eventStatus.test.js > event availability > blocks booking when sold out 1ms
 ✓ src/lib/eventStatus.test.js > event availability > blocks booking when the event has already started 1ms
 ✓ src/lib/eventStatus.test.js > event availability > treats the exact start moment as started 1ms
 ✓ src/lib/eventStatus.test.js > event availability > flags low seat counts but not sold-out events 1ms
 ✓ src/lib/eventStatus.test.js > canCancel > allows cancelling a confirmed booking before the event starts 0ms
 ✓ src/lib/eventStatus.test.js > canCancel > does not allow cancelling an already cancelled booking 0ms
 ✓ src/lib/eventStatus.test.js > canCancel > does not allow cancelling after the event has started 0ms
 ✓ src/lib/eventStatus.test.js > bookingTotal > multiplies price by tickets and rounds to cents 1ms
 ✓ src/lib/eventStatus.test.js > datetime-local conversion > round-trips an ISO string through the input format 1ms
 ✓ src/lib/eventStatus.test.js > wristband date > leaves out the year for events this year and keeps it for later years 1ms
 ✓ src/lib/eventStatus.test.js > wristband date > carries no time, so it stays on one line 0ms
 ✓ src/pages/MyBookingsPage.test.jsx > <MyBookingsPage /> tickets > shows the booking code and a QR code for a confirmed booking 285ms
 ✓ src/pages/MyBookingsPage.test.jsx > <MyBookingsPage /> tickets > keeps the code but offers no QR code once a booking is cancelled 34ms
 ✓ src/components/EventCard.test.jsx > <EventCard /> > shows the event details 74ms
 ✓ src/components/CategoryTabs.test.jsx > <CategoryTabs /> > offers all events and every category 250ms
 ✓ src/components/CategoryTabs.test.jsx > <CategoryTabs /> > marks only the selected category as pressed 45ms
 ✓ src/components/BookModal.test.jsx > <BookModal /> > starts with one ticket and shows the total 113ms
 ✓ src/components/EventCard.test.jsx > <EventCard /> > lets the user book an available event 228ms
 ✓ src/components/EventCard.test.jsx > <EventCard /> > disables Book when the event is sold out 22ms
 ✓ src/components/EventCard.test.jsx > <EventCard /> > disables Book when the event has already started 17ms
 ✓ src/components/EventCard.test.jsx > <EventCard /> > warns when only a few seats are left 10ms
 ✓ src/components/CategoryTabs.test.jsx > <CategoryTabs /> > reports the chosen category, and an empty value for all events 133ms
 ✓ src/pages/AuthPages.test.jsx > demo accounts on the login page > signs in as the demo user in one click 378ms
 ✓ src/components/BookModal.test.jsx > <BookModal /> > updates the total when the ticket count changes 351ms
 ✓ src/pages/AuthPages.test.jsx > demo accounts on the login page > signs in as the demo admin in one click 91ms
 ✓ src/pages/AuthPages.test.jsx > demo accounts on the login page > says how to create the accounts when the server does not have them 105ms
 ✓ src/components/BookModal.test.jsx > <BookModal /> > cannot go above the seats available or below one 184ms
 ✓ src/components/BookModal.test.jsx > <BookModal /> > books the chosen number of tickets 204ms
 ✓ src/components/BookModal.test.jsx > <BookModal /> > does not call the API for an invalid ticket count 214ms
 ✓ src/components/BookModal.test.jsx > <BookModal /> > shows the server error and stays open when booking fails 95ms

 Test Files  7 passed (7)
      Tests  35 passed (35)
   Start at  19:32:42
   Duration  6.53s (environment 70%, setup 15%, tests 8%, import 5%, worker 1%, transform 1%)
```
