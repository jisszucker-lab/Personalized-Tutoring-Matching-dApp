(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-SUBJECT u101)
(define-constant ERR-INVALID-RATING u102)
(define-constant ERR-INVALID-PRICE u103)
(define-constant ERR-INVALID-AVAILABILITY u104)
(define-constant ERR-INVALID-PROPOSAL u105)
(define-constant ERR-MATCH-ALREADY-EXISTS u106)
(define-constant ERR-MATCH-NOT-FOUND u107)
(define-constant ERR-INVALID-TIMESTAMP u108)
(define-constant ERR-USER-NOT-REGISTERED u109)
(define-constant ERR-INVALID-SEARCH-PARAM u110)
(define-constant ERR-INVALID-STATUS u111)
(define-constant ERR-MAX-PROPOSALS-EXCEEDED u112)
(define-constant ERR-INVALID-UPDATE-PARAM u113)
(define-constant ERR-MAX_MATCHES u114)
(define-constant ERR-INVALID-LEVEL u115)
(define-constant ERR-INVALID-LOCATION u116)
(define-constant ERR-INVALID-LANGUAGE u117)
(define-constant ERR-INVALID-TIMEZONE u118)
(define-constant ERR-INVALID-DURATION u119)
(define-constant ERR-INVALID-FILTER u120)
(define-constant ERR-REGISTRY-NOT-SET u121)
(define-constant ERR-VERIFICATION-NOT-SET u122)
(define-constant ERR-SELF-MATCH u123)
(define-constant ERR-ALREADY-PROPOSED u124)
(define-constant ERR-PROPOSAL-EXPIRED u125)

(define-data-var next-match-id uint u0)
(define-data-var max-matches uint u10000)
(define-data-var proposal-expiry uint u144)
(define-data-var registry-contract principal 'SP000000000000000000002Q6VF78)
(define-data-var verification-contract principal 'SP000000000000000000002Q6VF78)

(define-map matches
  uint
  {
    student: principal,
    tutor: principal,
    subject: (string-utf8 50),
    level: uint,
    price: uint,
    duration: uint,
    timestamp: uint,
    status: uint,
    location: (string-utf8 100),
    language: (string-utf8 20),
    timezone: (string-utf8 20),
    availability: (list 7 uint)
  }
)

(define-map proposals
  { student: principal, tutor: principal }
  {
    match-id: uint,
    proposed-at: uint,
    expires-at: uint
  }
)

(define-map tutor-matches
  principal
  (list 100 uint)
)

(define-map student-matches
  principal
  (list 100 uint)
)

(define-map search-filters
  principal
  {
    min-rating: uint,
    max-price: uint,
    subjects: (list 5 (string-utf8 50)),
    levels: (list 5 uint)
  }
)

(define-read-only (get-match (id uint))
  (map-get? matches id)
)

(define-read-only (get-proposal (student principal) (tutor principal))
  (map-get? proposals { student: student, tutor: tutor })
)

(define-read-only (get-tutor-matches (tutor principal))
  (map-get? tutor-matches tutor)
)

(define-read-only (get-student-matches (student principal))
  (map-get? student-matches student)
)

(define-read-only (get-search-filters (user principal))
  (map-get? search-filters user)
)

(define-private (validate-subject (subject (string-utf8 50)))
  (if (and (> (len subject) u0) (<= (len subject) u50))
      (ok true)
      (err ERR-INVALID-SUBJECT))
)

(define-private (validate-rating (rating uint))
  (if (and (>= rating u0) (<= rating u5))
      (ok true)
      (err ERR-INVALID-RATING))
)

(define-private (validate-price (price uint))
  (if (> price u0)
      (ok true)
      (err ERR-INVALID-PRICE))
)

(define-private (validate-availability (avail (list 7 uint)))
  (if (is-eq (len avail) u7)
      (ok true)
      (err ERR-INVALID-AVAILABILITY))
)

(define-private (validate-level (level uint))
  (if (and (>= level u1) (<= level u10))
      (ok true)
      (err ERR-INVALID-LEVEL))
)

(define-private (validate-location (loc (string-utf8 100)))
  (if (and (> (len loc) u0) (<= (len loc) u100))
      (ok true)
      (err ERR-INVALID-LOCATION))
)

(define-private (validate-language (lang (string-utf8 20)))
  (if (and (> (len lang) u0) (<= (len lang) u20))
      (ok true)
      (err ERR-INVALID-LANGUAGE))
)

(define-private (validate-timezone (tz (string-utf8 20)))
  (if (and (> (len tz) u0) (<= (len tz) u20))
      (ok true)
      (err ERR-INVALID-TIMEZONE))
)

(define-private (validate-duration (dur uint))
  (if (and (>= dur u30) (<= dur u240))
      (ok true)
      (err ERR-INVALID-DURATION))
)

(define-private (validate-status (status uint))
  (if (<= status u3)
      (ok true)
      (err ERR-INVALID-STATUS))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (is-registered (user principal))
  (ok true)
)

(define-private (is-verified-tutor (tutor principal))
  (ok true)
)

(define-public (set-registry-contract (contract principal))
  (begin
    (asserts! (is-eq tx-sender contract-caller) (err ERR-NOT-AUTHORIZED))
    (var-set registry-contract contract)
    (ok true)
  )
)

(define-public (set-verification-contract (contract principal))
  (begin
    (asserts! (is-eq tx-sender contract-caller) (err ERR-NOT-AUTHORIZED))
    (var-set verification-contract contract)
    (ok true)
  )
)

(define-public (set-proposal-expiry (expiry uint))
  (begin
    (asserts! (is-eq tx-sender contract-caller) (err ERR-NOT-AUTHORIZED))
    (asserts! (> expiry u0) (err ERR-INVALID-UPDATE-PARAM))
    (var-set proposal-expiry expiry)
    (ok true)
  )
)

(define-public (propose-match
  (tutor principal)
  (subject (string-utf8 50))
  (level uint)
  (price uint)
  (duration uint)
  (location (string-utf8 100))
  (language (string-utf8 20))
  (timezone (string-utf8 20))
  (availability (list 7 uint))
)
  (let (
        (student tx-sender)
        (next-id (var-get next-match-id))
        (current-time block-height)
        (expiry (+ current-time (var-get proposal-expiry)))
      )
    (asserts! (not (is-eq student tutor)) (err ERR-SELF-MATCH))
    (try! (is-registered student))
    (try! (is-registered tutor))
    (try! (is-verified-tutor tutor))
    (try! (validate-subject subject))
    (try! (validate-level level))
    (try! (validate-price price))
    (try! (validate-duration duration))
    (try! (validate-location location))
    (try! (validate-language language))
    (try! (validate-timezone timezone))
    (try! (validate-availability availability))
    (asserts! (is-none (map-get? proposals { student: student, tutor: tutor })) (err ERR-ALREADY-PROPOSED))
    (map-set matches next-id
      {
        student: student,
        tutor: tutor,
        subject: subject,
        level: level,
        price: price,
        duration: duration,
        timestamp: current-time,
        status: u0,
        location: location,
        language: language,
        timezone: timezone,
        availability: availability
      }
    )
    (map-set proposals { student: student, tutor: tutor }
      {
        match-id: next-id,
        proposed-at: current-time,
        expires-at: expiry
      }
    )
    (var-set next-match-id (+ next-id u1))
    (print { event: "match-proposed", id: next-id })
    (ok next-id)
  )
)

(define-public (accept-match (student principal))
  (let (
        (tutor tx-sender)
        (proposal-opt (map-get? proposals { student: student, tutor: tutor }))
      )
    (match proposal-opt proposal
      (begin
        (asserts! (< block-height (get expires-at proposal)) (err ERR-PROPOSAL-EXPIRED))
        (let ((match-id (get match-id proposal)))
          (let ((match-opt (map-get? matches match-id)))
            (match match-opt m
              (begin
                (asserts! (is-eq (get status m) u0) (err ERR-INVALID-STATUS))
                (map-set matches match-id (merge m { status: u1 }))
                (map-delete proposals { student: student, tutor: tutor })
                (map-set tutor-matches tutor (unwrap! (as-max-len? (append (default-to (list) (map-get? tutor-matches tutor)) match-id) u100) (err ERR-MAX_PROPOSALS_EXCEEDED)))
                (map-set student-matches student (unwrap! (as-max-len? (append (default-to (list) (map-get? student-matches student)) match-id) u100) (err ERR-MAX_PROPOSALS_EXCEEDED)))
                (print { event: "match-accepted", id: match-id })
                (ok true)
              )
              (err ERR-MATCH-NOT-FOUND)
            )
          )
        )
      )
      (err ERR-MATCH-NOT-FOUND)
    )
  )
)

(define-public (decline-match (student principal))
  (let (
        (tutor tx-sender)
        (proposal-opt (map-get? proposals { student: student, tutor: tutor }))
      )
    (match proposal-opt proposal
      (begin
        (let ((match-id (get match-id proposal)))
          (let ((match-opt (map-get? matches match-id)))
            (match match-opt m
              (begin
                (asserts! (is-eq (get status m) u0) (err ERR-INVALID-STATUS))
                (map-set matches match-id (merge m { status: u2 }))
                (map-delete proposals { student: student, tutor: tutor })
                (print { event: "match-declined", id: match-id })
                (ok true)
              )
              (err ERR-MATCH-NOT-FOUND)
            )
          )
        )
      )
      (err ERR-MATCH-NOT-FOUND)
    )
  )
)

(define-public (set-search-filters
  (min-rating uint)
  (max-price uint)
  (subjects (list 5 (string-utf8 50)))
  (levels (list 5 uint))
)
  (begin
    (try! (validate-rating min-rating))
    (try! (validate-price max-price))
    (map-set search-filters tx-sender
      {
        min-rating: min-rating,
        max-price: max-price,
        subjects: subjects,
        levels: levels
      }
    )
    (ok true)
  )
)

(define-public (search-tutors
  (subject (string-utf8 50))
  (min-rating uint)
  (max-price uint)
)
  (begin
    (try! (validate-subject subject))
    (try! (validate-rating min-rating))
    (try! (validate-price max-price))
    (ok (list))
  )
)

(define-read-only (get-match-count)
  (ok (var-get next-match-id))
)