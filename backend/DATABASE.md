# vinf21 MongoDB data model

Database **vinf21**. All eight collections exist in Atlas. This records the model review migration on 2026-12-13. No collection or source record was deleted.

## ERD

~~~mermaid
erDiagram
  USERS ||--o{ FAVORITES : "firebaseUid = userUid"
  USERS ||--o{ VIEW_HISTORY : "firebaseUid = userUid"
  USERS ||--o{ TEST_DRIVES : "firebaseUid = userUid"
  USERS ||--o{ ORDERS : "firebaseUid = userUid"
  VEHICLES ||--o{ FAVORITES : "id = vehicleId"
  VEHICLES ||--o{ VIEW_HISTORY : "id = vehicleId"
  VEHICLES ||--o{ TEST_DRIVES : "id = vehicleId"
  VEHICLES ||--o{ ORDERS : "id = vehicleId"
  USERS { ObjectId _id PK
    string firebaseUid UK
    string email }
  VEHICLES { ObjectId _id PK
    string id UK
    array variants }
  SHOWROOMS { string id UK
    object location "optional GeoJSON Point"
    number latitude
    number longitude }
  CHARGING_STATIONS { string id UK
    string station_code
    object location "optional GeoJSON Point"
    number latitude
    number longitude }
  FAVORITES { ObjectId _id PK
    string userUid FK
    string vehicleId FK }
  VIEW_HISTORY { ObjectId _id PK
    string userUid FK
    string vehicleId FK
    date viewedAt }
  TEST_DRIVES { ObjectId _id PK
    string userUid FK
    string vehicleId FK
    object vehicleSnapshot }
  ORDERS { ObjectId _id PK
    string userUid FK
    string vehicleId FK
    string variantId
    object vehicleSnapshot
    object priceSnapshot }
~~~

MongoDB references are logical references. Server routes must derive user identity from a Firebase Admin verified token. Do not trust a UID supplied in request JSON.

## Atlas verification

Atlas ping succeeded. Before migration, a compressed Extended JSON backup was written to **backups/mongodb/vinf21-before-model-review-2026-12-13T07-09-17.224Z.ejson.gz** and excluded from Git. The migration checked collection counts against that backup before changing data.

| Collection | Documents | Indexes including _id | Unique key | Validator |
| --- | ---: | ---: | --- | --- |
| users | 1 after local Firebase sync (0 at migration) | 3 | firebaseUid | strict |
| vehicles | 45 | 2 | id | required id, name and dates |
| showrooms | 489 | 4 | id | required id, name and dates |
| charging_stations | 6,486 | 5 | id | required id, name and dates |
| favorites | 1 | 3 | userUid + vehicleId | strict |
| view_history | 3 | 5 | userUid + vehicleId | strict |
| test_drives | 0 | 4 | pending slot | strict |
| orders | 1 | 4 | pending configuration | strict |

Catalog ID duplicate checks returned zero. Favorites have a compound unique index. User email is indexed but not unique because Firebase UID is the account identity.

Showrooms have a location 2dsphere index. 418/489 received GeoJSON Points. Charging stations have a location 2dsphere index. 6,444/6,486 received Points. Remaining records have no valid source GPS and remain available without a fabricated location. Original latitude/longitude remain unchanged. GeoJSON order is [longitude, latitude].

Catalog timestamps are BSON dates. The importer sets createdAt only on insertion and refreshes updatedAt on import. Source verification dates remain separately preserved. Final Atlas inspection reported vinf21 at 6,152,192 bytes. sample_mflix was 178,040,832 bytes and was not modified. Storage totals are point-in-time Atlas statistics.

The first import inserted 45 vehicles, 489 showrooms and 6,486 charging stations. Reruns inserted zero new documents. A further rerun after migration also inserted zero.

## Data dictionary

### Common conventions

- Mongo _id is an internal ObjectId. Source id remains the stable catalog identifier.
- New application fields use camelCase. Imported source names and values remain as supplied to preserve provenance.
- createdAt and updatedAt are BSON dates. verified_at, verifiedDate, sourceDate and other source dates retain their original representation.
- Missing, null, explicit not-applicable, and zero are distinct. Do not infer a zero or a no-feature value from a missing field.
- GeoJSON location is optional and derived only from valid numeric coordinates. Original latitude and longitude are retained.
- Power levels and max power use kW where indicated. Order monetary snapshots use a non-negative integer in VND. Existing specification and price source values are not rewritten.

### users

| Field | BSON type | Rule |
| --- | --- | --- |
| _id | ObjectId | Generated primary key |
| firebaseUid | string | Required, unique, verified Firebase UID |
| email | string/null | Optional profile field, indexed, not unique |
| displayName | string | Optional |
| photoURL | string/null | Optional profile URL |
| emailVerified | bool | Optional Firebase state |
| preferences | object | Optional language (vi/en/fr/de) and theme (light/dark) |
| lastLoginAt | date | Latest verified Firebase auth_time converted from seconds to BSON date |
| createdAt, updatedAt | date | Mongoose timestamps |

The strict validator allows only the fields above. The sync handler updates only verified profile fields, leaving unrelated preferences untouched. Atomic upsert by firebaseUid and a unique index prevent duplicate users. A concurrent UID collision retries as an update. $max protects lastLoginAt against older sessions. A page restore may change updatedAt without changing lastLoginAt. Passwords, access tokens and ID tokens are not stored.

~~~json
{"firebaseUid":"verified-firebase-uid","email":"person@example.com","displayName":"Example User","photoURL":null,"emailVerified":true,"lastLoginAt":{"$date":"2026-12-13T07:00:00Z"},"createdAt":{"$date":"2026-12-13T07:00:00Z"},"updatedAt":{"$date":"2026-12-13T07:00:00Z"}}
~~~

### vehicles

| Field | BSON type | Rule |
| --- | --- | --- |
| _id | ObjectId | Generated primary key |
| id, name | string | Required; id unique |
| variants | array of embedded objects | Original configuration and spec values |
| groups | array | Source comparison groups |
| source, sources, additionalSources | string/array | Provenance links |
| sourceDate, reviewedDate, baseSourceDate | source strings | Preserved verbatim |
| status, historical, conflicts, missing, note | source fields | Retained from specification data |
| createdAt, updatedAt | date | Database timestamps |

Variants are embedded because their specifications are fetched with the parent vehicle and form one compact source catalog.

~~~json
{"id":"vf5","name":"VF 5","variants":[{"id":"plus","name":"Plus","rows":[]}],"source":"https://vinfastauto.com/","sourceDate":"2026-12-13","createdAt":{"$date":"2026-12-13T07:09:17Z"},"updatedAt":{"$date":"2026-12-13T07:09:17Z"}}
~~~

### showrooms

| Field | BSON type | Rule |
| --- | --- | --- |
| id | string | Required source ID, unique |
| name | string | Required |
| types | string array | Facility classifications |
| address, province, ward, old_address | string/null | Source/current/historic address text |
| latitude, longitude | number/null | Original coordinates |
| location | GeoJSON Point | Optional derived [longitude, latitude] |
| phone, website, operator | string/null | Source contact |
| opening_hours | object/null | Source hours, no inferred open status |
| sources, supplemental_sources | arrays | Provenance |
| quality_flags, original_quality_flags | arrays | Data quality metadata |
| verified_at, verification, gps_source, service_filters | source values | Kept as provided |
| createdAt, updatedAt | date | Database timestamps |

~~~json
{"id":"S53301","name":"VinFast showroom","types":["car_showroom"],"address":"Source address","province":"An Giang","ward":"Rạch Giá","latitude":9.960258,"longitude":105.130338,"location":{"type":"Point","coordinates":[105.130338,9.960258]},"sources":["https://example.com/source"],"quality_flags":[],"createdAt":{"$date":"2026-12-13T07:09:17Z"},"updatedAt":{"$date":"2026-12-13T07:09:17Z"}}
~~~

### charging_stations

| Field | BSON type | Rule |
| --- | --- | --- |
| id | string | Required unique key derived from source station code |
| station_code, station_codes | string/array | Source identifiers |
| name | string | Required |
| operator, address, old_address, province, ward | string/null | Source attributes |
| latitude, longitude | number/null | Original coordinates |
| location | GeoJSON Point | Optional derived point, 2dsphere indexed |
| charging_types, connector_types | arrays/null | Source classifications |
| power_levels_kw, max_power_kw | number array/number | kW |
| total_charging_ports, port_groups | number/array | Reported port count and grouped type/power/count |
| sources, gps_source, quality_flags, verified_at | source fields | Provenance and quality |
| status, access_type, opening_hours, amenities, phone | source fields/null | Never inferred if absent |
| createdAt, updatedAt | date | Database timestamps |

~~~json
{"id":"vf-C.KGI0056","station_code":"C.KGI0056","name":"Charging station","province":"An Giang","latitude":9.481291,"longitude":105.287521,"location":{"type":"Point","coordinates":[105.287521,9.481291]},"charging_types":["DC"],"power_levels_kw":[60],"total_charging_ports":8,"port_groups":[{"type":"DC","kw":60,"ports":8}],"sources":["https://example.com/source"],"createdAt":{"$date":"2026-12-13T07:09:17Z"},"updatedAt":{"$date":"2026-12-13T07:09:17Z"}}
~~~

### favorites

| Field | BSON type | Rule |
| --- | --- | --- |
| userUid | string | Required reference to users.firebaseUid |
| vehicleId | string | Required reference to vehicles.id |
| createdAt, updatedAt | date | Timestamps |

Compound unique userUid + vehicleId prevents duplicate favorites.

~~~json
{"userUid":"verified-firebase-uid","vehicleId":"vf5","createdAt":{"$date":"2026-12-13T07:00:00Z"},"updatedAt":{"$date":"2026-12-13T07:00:00Z"}}
~~~

### view_history

| Field | BSON type | Rule |
| --- | --- | --- |
| userUid, vehicleId | string | Required logical references |
| viewedAt | date | Required, defaults to now |
| createdAt, updatedAt | date | Timestamps |

~~~json
{"userUid":"verified-firebase-uid","vehicleId":"vf5","viewedAt":{"$date":"2026-12-13T07:00:00Z"},"createdAt":{"$date":"2026-12-13T07:00:00Z"},"updatedAt":{"$date":"2026-12-13T07:00:00Z"}}
~~~

### test_drives

| Field | BSON type | Rule |
| --- | --- | --- |
| userUid, vehicleId | string | Required verified-user/catalog references |
| vehicleSnapshot | object | Required selected configuration snapshot |
| scheduledAt | date | End of selected day in Vietnam, not an assigned appointment time |
| contact.name, contact.phone | string | Required, with consent/retention controls needed |
| status | enum | pending, confirmed, completed, cancelled; defaults pending |
| createdAt, updatedAt | date | Timestamps |

~~~json
{"userUid":"verified-firebase-uid","vehicleId":"vf5","vehicleSnapshot":{"name":"VF 5","variantId":"plus"},"scheduledAt":{"$date":"2026-12-20T02:00:00Z"},"contact":{"name":"Example User","phone":"+84000000000"},"status":"pending","createdAt":{"$date":"2026-12-13T07:00:00Z"},"updatedAt":{"$date":"2026-12-13T07:00:00Z"}}
~~~

### orders

| Field | BSON type | Rule |
| --- | --- | --- |
| userUid | string | Required Firebase UID |
| vehicleId, variantId | string | Required catalog/configuration references |
| vehicleSnapshot | object | Required immutable selected configuration snapshot |
| priceSnapshot.amount | integer | Required non-negative VND amount |
| priceSnapshot.currency | enum | Required VND |
| status | enum | pending, confirmed, paid, cancelled, fulfilled, refunded |
| createdAt, updatedAt | date | Timestamps |

~~~json
{"userUid":"verified-firebase-uid","vehicleId":"vf5","variantId":"plus","vehicleSnapshot":{"name":"VF 5","variantName":"Plus","configuration":{}},"priceSnapshot":{"amount":529000000,"currency":"VND"},"status":"pending","createdAt":{"$date":"2026-12-13T07:00:00Z"},"updatedAt":{"$date":"2026-12-13T07:00:00Z"}}
~~~

Orders are schema scaffolding only. No payment processing or order endpoint exists.

## Indexes and validation

- Built-in unique _id index on every collection.
- Unique users.firebaseUid; non-unique users.email.
- Unique vehicles.id, showrooms.id and charging_stations.id.
- showrooms.province; charging_stations.station_code and province.
- 2dsphere showrooms.location and charging_stations.location.
- Unique compound favorites(userUid, vehicleId).
- view_history(userUid, viewedAt descending), plus existing single-field userUid and viewedAt indexes.
- test_drives(userUid), test_drives(status), orders(userUid), orders(status).
- Catalog validators require source id/name and BSON timestamps, constrain coordinate ranges and power/count types, while allowing extra original source fields.
- User-owned collections use strict validators. User schema accepts only Firebase profile fields and validated preferences; it has no password/token field.
- Workflow schemas require ownership/reference fields, enum statuses and order price/configuration snapshots.

## Modeling decisions and migration history

The source catalogs are embedded at the variant/configuration level because details are read together and source fidelity matters. User actions reference Firebase UID and vehicle ID to avoid duplicating catalog documents. Test drives/orders embed the selected vehicle snapshot so future catalog edits do not rewrite history. Orders also embed the integer VND amount at order time.

Imported source property names mix snake_case, PascalCase and camelCase. They remain unchanged as provenance. New application-owned fields use camelCase. A future API DTO can present consistent names without rewriting source records.

The migration was additive: it added BSON timestamps, derived GeoJSON only from valid existing coordinates, applied validators and indexes. It preserved IDs, sources, original coordinates and source fields. Records without coordinates remain unmapped geographically.

Before future migrations, run **npm run db:backup --prefix backend**. Backups are compressed Extended JSON under the Git-ignored backups/mongodb directory. The migration script requires a backup path and verifies collection counts before writing. Example:

~~~sh
npm run db:migrate:model-review --prefix backend -- --backup=backups/mongodb/<snapshot>.ejson.gz
~~~

For recovery, stop writes and use a reviewed Atlas restore or dedicated restore process. Do not restore or alter sample_mflix as part of this application migration.

## Workflow constraints · 2026-12-13

Logical backup before adding indexes and preferences is in the ignored backups/mongodb folder, timestamp 2026-12-13T10-22-19.973Z. No collection was replaced. view_history has a unique pair (userUid, vehicleId). Repeated views update viewedAt. The interface returns ten records, clearing removes all records owned by the requester.

The first 24 hex characters of SHA-256 over model name, UID and requestId form the booking ObjectId. Pending unique indexes also cover UID, vehicle, variant and showroom plus scheduledAt for drives or color and accessoryId for orders. Cancelled records remain in history. The snapshot freezes name, variant, showroom, province, color, basePrice, paint surcharge, accessory and price, estimated plate and total where applicable. priceSnapshot.amount is the estimated total in whole VND. No payment is processed.

Showroom service evidence is optional in source data. verifiedServices entries must specify service, type, source, verifiedAt and optionally vehicleIds. Only populate after reviewing supported services and matching the exact ID. Pickup also accepts car_showroom records verified for vehicle sales with the official sales source. Service centers and unverified scooter addresses alone do not qualify. No test-drive service was identified in Atlas. Simulated drives allow car_showroom and existing scooter directory entries with their original IDs. The optional vehicleSnapshot.serviceVerified boolean records service evidence separately. The display reference is derived at read time with no change to ObjectId or prior documents.

## Bổ sung giai đoạn cuối

~~~mermaid
erDiagram
  USERS ||--o{ SAVED_COMPARISONS : "firebaseUid = userUid"
  USERS ||--o{ SAVED_ESTIMATES : "firebaseUid = userUid"
  USERS ||--o{ SERVICE_BOOKINGS : "firebaseUid = userUid"
  USERS ||--o{ ACCESSORY_ORDERS : "firebaseUid = userUid"
  VEHICLES ||--o{ SERVICE_BOOKINGS : "id = vehicleId"
  SHOWROOMS ||--o{ SERVICE_BOOKINGS : "id = vehicleSnapshot.showroomId"
~~~

| Collection | Trường bổ sung ngoài _id, userUid, createdAt, updatedAt | Chỉ mục |
| --- | --- | --- |
| saved_comparisons | name string, vehicles 2–4 cặp modelId/variantId | userUid + updatedAt |
| saved_estimates | name, tool, inputs, totals, currency VND, calculatedAt | userUid + updatedAt |
| service_bookings | requestKey string, status pending/cancelled, vehicleId, scheduledAt, vehicleSnapshot | userUid + createdAt, unique userUid + requestKey khi pending |
| accessory_orders | requestKey string, status pending/cancelled, vehicleSnapshot.items, priceSnapshot | userUid + createdAt, unique userUid + requestKey khi pending |

Đơn phụ kiện lưu riêng để giữ validator đơn xe bắt buộc vehicleId/variantId và giữ tương thích đơn cũ. SKU lấy trực tiếp từ data/accessories.js. Giỏ lưu trên thiết bị. Không cần collection phụ kiện hoặc giỏ. Snapshot đơn giữ tên, SKU, ảnh, đơn giá và số lượng tại lúc tạo.

Sau sao lưu, chạy `node backend/scripts/enable-final-workflows.js --backup-completed`. Script kiểm tra tài liệu đã có trước khi áp lại validator, thêm index và giữ nguyên các collection cũ. Sao lưu tiếp theo bao gồm bốn collection mới.
