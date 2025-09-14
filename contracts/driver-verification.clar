(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-ALREADY-VERIFIED u101)
(define-constant ERR-INVALID-SIGNATURE u102)
(define-constant ERR-INVALID-LICENSE-HASH u103)
(define-constant ERR-VERIFIER-NOT-FOUND u104)
(define-constant ERR-INVALID-TIMESTAMP u105)
(define-constant ERR-DRIVER-NOT-FOUND u106)
(define-constant ERR-INVALID-STATUS u107)
(define-constant ERR-UPDATE-NOT-ALLOWED u108)
(define-constant ERR-INVALID-VERIFIER u109)
(define-constant ERR-MAX-VERIFIERS-EXCEEDED u110)

(define-data-var contract-owner principal tx-sender)
(define-data-var trusted-verifiers (list 10 principal) (list tx-sender))
(define-data-var verifier-count uint u1)
(define-data-var max-verifiers uint u10)

(define-map driver-verifications
  { driver-id: principal }
  { is-verified: bool, verifier: principal, timestamp: uint, license-hash: (buff 32), status: (string-utf8 20) })

(define-map verification-requests
  { driver-id: principal }
  { license-hash: (buff 32), request-timestamp: uint, verifier: principal })

(define-read-only (get-driver-verification (driver-id principal))
  (map-get? driver-verifications { driver-id: driver-id }))

(define-read-only (get-verification-request (driver-id principal))
  (map-get? verification-requests { driver-id: driver-id }))

(define-read-only (get-trusted-verifiers)
  (var-get trusted-verifiers))

(define-read-only (get-verifier-count)
  (ok (var-get verifier-count)))

(define-read-only (is-verifier (verifier principal))
  (ok (is-some (index-of (var-get trusted-verifiers) verifier))))

(define-private (validate-license-hash (license-hash (buff 32)))
  (if (> (len license-hash) u0) (ok true) (err ERR-INVALID-LICENSE-HASH)))

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height) (ok true) (err ERR-INVALID-TIMESTAMP)))

(define-private (validate-status (status (string-utf8 20)))
  (if (or (is-eq status u"active") (is-eq status u"suspended")) (ok true) (err ERR-INVALID-STATUS)))

(define-private (validate-verifier (verifier principal))
  (if (is-some (index-of (var-get trusted-verifiers) verifier)) (ok true) (err ERR-INVALID-VERIFIER)))

(define-public (add-trusted-verifier (verifier principal))
  (let ((current-count (var-get verifier-count)))
    (asserts! (is-eq tx-sender (var-get contract-owner)) (err ERR-NOT-AUTHORIZED))
    (asserts! (< current-count (var-get max-verifiers)) (err ERR-MAX-VERIFIERS-EXCEEDED))
    (asserts! (is-none (index-of (var-get trusted-verifiers) verifier)) (err ERR-INVALID-VERIFIER))
    (var-set trusted-verifiers (unwrap! (as-max-len? (append (var-get trusted-verifiers) verifier) u10) (err ERR-MAX-VERIFIERS-EXCEEDED)))
    (var-set verifier-count (+ current-count u1))
    (ok true)))

(define-public (remove-trusted-verifier (verifier principal))
  (let ((verifiers (var-get trusted-verifiers))
        (current-count (var-get verifier-count)))
    (asserts! (is-eq tx-sender (var-get contract-owner)) (err ERR-NOT-AUTHORIZED))
    (asserts! (is-some (index-of verifiers verifier)) (err ERR-VERIFIER-NOT-FOUND))
    (var-set trusted-verifiers (filter (lambda (v) (not (is-eq v verifier))) verifiers))
    (var-set verifier-count (- current-count u1))
    (ok true)))

(define-public (request-verification (license-hash (buff 32)) (verifier principal))
  (begin
    (try! (validate-license-hash license-hash))
    (try! (validate-verifier verifier))
    (asserts! (is-none (map-get? driver-verifications { driver-id: tx-sender })) (err ERR-ALREADY-VERIFIED))
    (map-set verification-requests
      { driver-id: tx-sender }
      { license-hash: license-hash, request-timestamp: block-height, verifier: verifier })
    (ok true)))

(define-public (verify-driver (driver-id principal) (signature (buff 65)) (license-hash (buff 32)))
  (let ((verifier tx-sender)
        (request (map-get? verification-requests { driver-id: driver-id })))
    (asserts! (is-some (index-of (var-get trusted-verifiers) verifier)) (err ERR-NOT-AUTHORIZED))
    (asserts! (is-some request) (err ERR-DRIVER-NOT-FOUND))
    (asserts! (is-eq license-hash (get license-hash (unwrap! request (err ERR-DRIVER-NOT-FOUND)))) (err ERR-INVALID-LICENSE-HASH))
    (asserts! (is-eq (hash160 signature) license-hash) (err ERR-INVALID-SIGNATURE))
    (map-set driver-verifications
      { driver-id: driver-id }
      { is-verified: true, verifier: verifier, timestamp: block-height, license-hash: license-hash, status: u"active" })
    (map-delete verification-requests { driver-id: driver-id })
    (ok true)))

(define-public (update-driver-status (driver-id principal) (status (string-utf8 20)))
  (let ((verification (map-get? driver-verifications { driver-id: driver-id })))
    (asserts! (is-eq tx-sender (var-get contract-owner)) (err ERR-NOT-AUTHORIZED))
    (asserts! (is-some verification) (err ERR-DRIVER-NOT-FOUND))
    (try! (validate-status status))
    (map-set driver-verifications
      { driver-id: driver-id }
      (merge (unwrap! verification (err ERR-DRIVER-NOT-FOUND))
             { status: status, timestamp: block-height }))
    (ok true)))

(define-public (set-max-verifiers (new-max uint))
  (begin
    (asserts! (is-eq tx-sender (var-get contract-owner)) (err ERR-NOT-AUTHORIZED))
    (asserts! (> new-max (var-get verifier-count)) (err ERR-MAX-VERIFIERS-EXCEEDED))
    (var-set max-verifiers new-max)
    (ok true)))