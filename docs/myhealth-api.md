# myhealth — notes for the frontend

Decisions and hints from the backend that the frontend (myhealth-ui) must take into account. Updated with
every backend feature.

## API basics

- **Base URL (local):** `http://localhost:8083/api/v1`. Swagger UI is at
  `http://localhost:8083/swagger-ui.html` (OpenAPI JSON at `/v3/api-docs`), only when the backend runs
  locally. The TypeScript types can be generated from it.
- **CORS** allows only `http://localhost:5175` locally.
- **Login:** every endpoint needs `Authorization: Bearer <access token>` from gatekeeper. Its
  `INTEGRATION.md` is the full guide. The client id is `myhealth-web`, the redirect URI
  `http://localhost:5175/callback` and the post-logout one `http://localhost:5175/`.
  - `401 auth.unauthenticated`: refresh the token once and retry. If that fails, start the login again.
  - `403 auth.forbidden`: the user doesn't have the role `USER`. Show "no access"; a new login would loop.
- **Numbers** are JSON numbers (`80.55`). **Dates** without a time are `YYYY-MM-DD`: send the day of the
  user's device.
- **Lists** are paged: `page` (from 0), `size` (20 by default, 100 at most) and `sort` (`date,desc`). The
  answer has `content` and `page` (`size`, `number`, `totalElements`, `totalPages`).
- **Editing:** send back the `version` that was read. An old one gets a `409`: reload and let the user try
  again.
- **Request id:** every answer has an `X-Request-Id` header, and every error the same value as
  `requestId`. Show it with an error, to find it in the logs.

## Errors

RFC 9457 Problem Details. The backend writes only English: **translate by `code`**, with the values of
`args`, never by the text.

```json
{ "status": 422, "title": "Unprocessable Content", "detail": "There is already a weight on 2026-01-05",
  "code": "weight.dateTaken", "args": { "date": "2026-01-05" }, "requestId": "3f1c2a9e-..." }
```

`request.validation` has the first error of each field in `errors`:

```json
{ "status": 400, "code": "request.validation",
  "errors": { "kilos": { "code": "DecimalMax", "message": "must be less than or equal to 300",
                         "args": { "inclusive": true, "value": "300" } } } }
```

| Code | Status | `args` | Meaning |
|---|---|---|---|
| `request.validation` | 400 | — | Invalid body; see `errors` |
| `request.invalidSort` | 400 | `property` | Unknown `sort` property |
| `request.invalid` | 4xx | — | Any other invalid request (malformed JSON, unknown enum value, a decimal in a whole number, wrong date, unknown path) |
| `auth.unauthenticated` | 401 | — | No valid access token |
| `auth.forbidden` | 403 | — | The user doesn't have the role `USER` |
| `profile.notFound` | 404 | `id` | The user has no profile yet: show the form to create it |
| `profile.exists` | 422 | — | The user already has a profile: edit it instead |
| `profile.age` | 422 | `min`, `max` | The age must be between 18 and 120 years |
| `weight.notFound` | 404 | `id` | It doesn't exist or belongs to another user |
| `weight.dateTaken` | 422 | `date` | There is already a weight on that day: offer to edit it |
| `weight.futureDate` | 422 | `date` | The date is in the future |
| `weight.dateTooOld` | 422 | `date`, `min` | The date is before 1900-01-01: probably a typing mistake |
| `weight.fatMissing` | 422 | — | `composition` needs `fatKilos` or `fatPercent` |
| `weight.partTooHeavy` | 422 | `field`, `max` | That part of `composition` weighs more than the whole body: probably a typing mistake |
| `skinfold.notFound`, `tapeMeasure.notFound` | 404 | `id` | It doesn't exist or belongs to another user |
| `skinfold.dateTaken`, `tapeMeasure.dateTaken` | 422 | `date` | There is already one on that day: offer to edit it |
| `skinfold.futureDate`, `tapeMeasure.futureDate` | 422 | `date` | The date is in the future |
| `skinfold.dateTooOld`, `tapeMeasure.dateTooOld` | 422 | `date`, `min` | The date is before 1900-01-01: probably a typing mistake |
| `skinfold.profileMissing` | 422 | — | Create the profile first |
| `skinfold.foldsMissing` | 422 | — | No method has all its folds for the user's sex |
| `tapeMeasure.empty` | 422 | — | Send at least one measure |
| `food.notFound` | 404 | `id` | It doesn't exist or belongs to another user |
| `food.nameTaken` | 422 | `id`, `name`, `active` | The user already has a food with that name (ignoring case and accents). If `active` is `false` it is hidden: offer to show it again |
| `food.usdaTaken` | 422 | `id`, `name`, `active` | That food of the USDA is already saved. The same as above if it is hidden |
| `food.usdaValues` | 422 | — | In a food of the USDA, only the name and the portions can change |
| `food.kcalTooHigh` | 422 | `max`, `unit` | More than `max` kcal per 100 g or ml: probably a typing mistake, or kJ |
| `food.nutrientsTooHigh` | 422 | `max`, `unit` | Protein + carbohydrates + fat are more than `max` g per 100 g or ml |
| `food.portionRepeated` | 422 | `name` | Two portions have the same name (ignoring case) |
| `food.unitInUse` | 422 | `unit` | Some recipe (maybe a hidden one), the weekly plan or some day has the food, so it stays in `unit` |
| `food.unknown` | 422 | `foodId` | The food of an ingredient, of the plan or of a day doesn't exist or belongs to another user |
| `recipe.notFound` | 404 | `id` | It doesn't exist or belongs to another user |
| `recipe.nameTaken` | 422 | `id`, `name`, `active` | The user already has a recipe with that name (ignoring case and accents). If `active` is `false` it is hidden: offer to show it again |
| `recipe.amountOrPortion` | 422 | `position` | The ingredient in that position (from 0) has both `amount` and `portion`, or neither |
| `recipe.foodHidden` | 422 | `foodId`, `foodName` | That food is hidden and wasn't in the recipe: show it again first |
| `recipe.portionUnknown` | 422 | `foodId`, `foodName`, `portion` | The food doesn't have that portion now (it was renamed or removed): let the user choose another one |
| `usda.notFound` | 404 | `id` | The USDA doesn't have that food, or not with all its values |
| `usda.unavailable` | 503 | — | The USDA doesn't answer. The user's own list still works |
| `usda.limit` | 503 | — | Too many searches in the last hour, by all the users together: try again later |
| `plan.profileMissing` | 422 | — | Create the profile first |
| `plan.mealRepeated` | 422 | `mealId` | The same meal is twice in the day |
| `plan.foodOrRecipe` | 422 | `mealId`, `position` | The item in that position of the meal (from 0) isn't a food with `amount` or `portion`, nor a recipe with `servings` |
| `plan.amountOrPortion` | 422 | `mealId`, `position` | That food has both `amount` and `portion`, or neither |
| `plan.foodHidden` | 422 | `foodId`, `foodName` | That food is hidden and wasn't in the day: show it again first |
| `plan.recipeHidden` | 422 | `recipeId`, `recipeName` | The same with a recipe |
| `plan.sameDay` | 422 | `day` | A day can't be copied to itself |
| `plan.portionUnknown` | 422 | `foodId`, `foodName`, `portion` | The food doesn't have that portion now (it was renamed or removed): let the user choose another one |
| `meal.unknown` | 422 | `mealId` | The meal doesn't exist or belongs to another user |
| `recipe.unknown` | 422 | `recipeId` | A recipe of the plan or of a day doesn't exist or belongs to another user |
| `day.notFound` | 404 | `id` | That day was never opened: open it with `PUT`. `id` is the date |
| `dayItem.notFound` | 404 | `id` | The item isn't in that day now, for example because the plan was copied again: reload |
| `dayExercise.notFound` | 404 | `id` | The same with an exercise of the day |
| `day.futureDate` | 422 | `date` | The date is in the future |
| `day.dateTooOld` | 422 | `date`, `min` | The date is before 1900-01-01: probably a typing mistake |
| `day.profileMissing` | 422 | — | Create the profile first |
| `day.alreadyRecorded` | 422 | — | The plan can't be copied again: something is confirmed, skipped or added |
| `day.itemNotPlanned` | 422 | `id` | What the user added (a food, a recipe or an exercise) can't be skipped or taken back: delete it |
| `day.itemPlanned` | 422 | `id` | What was planned can't be deleted: skip it |
| `day.tooManyItems` | 422 | `max` | The user already added `max` items to that meal |
| `day.tooManyExercises` | 422 | `max` | The user already added `max` exercises to that day |
| `day.weightMissing` | 422 | `exercise`, `date` | There is no weight up to that day, so no estimate: ask for the calories of that exercise, or for a weight |
| `day.exerciseAnswer` | 422 | — | The minutes or the calories were sent without `CONFIRMED`, or `kcal` together with `estimate` |
| `day.foodOrRecipe` | 422 | — | The amount isn't of its kind (a food has `amount` or `portion`, a recipe `servings`), or it was sent without `CONFIRMED` |
| `day.amountOrPortion` | 422 | — | The food has both `amount` and `portion`, or neither |
| `day.foodHidden` | 422 | `foodId`, `foodName` | That food is hidden and isn't in the day: show it again first |
| `day.recipeHidden` | 422 | `recipeId`, `recipeName` | The same with a recipe |
| `day.portionUnknown` | 422 | `foodId`, `foodName`, `portion` | Neither the item nor the food has that portion now: let the user choose another one |
| `balance.notToday` | 422 | `today` | `today` isn't today anywhere in the world: send the day of the device, calculated again |
| `balance.futureDate` | 422 | `date` | The day or the week is after `today` |
| `balance.dateTooOld` | 422 | `date`, `min` | The date is before 1900-01-01: probably a typing mistake |
| `balance.notMonday` | 422 | `date`, `monday` | The week's date isn't a Monday. `monday` is the right one |
| `balance.profileMissing` | 422 | — | Create the profile first |
| `exercise.levelUnknown` | 422 | `exercise` | That exercise doesn't have that level |
| `exercise.futureDate` | 422 | `date` | The date is in the future |
| `exercise.dateTooOld` | 422 | `date`, `min` | The date is before 1900-01-01: probably a typing mistake |
| `exercise.profileMissing` | 422 | — | Create the profile first |
| `exercise.weightMissing` | 422 | `date` | There is no weight up to that date: record one first |
| `strengthExercise.notFound` | 404 | `id` | It doesn't exist or belongs to another user |
| `strengthExercise.nameTaken` | 422 | `id`, `name`, `active` | The user already has an own strength exercise with that name (ignoring case and accents). If `active` is `false` it is hidden: offer to show it again |
| `strengthExercise.tooMany` | 422 | `max` | The user already has `max` own ones, hidden ones too: offer to rename one that isn't used |
| `strengthExercise.typeInUse` | 422 | `type` | Some session has the exercise, so its type can't change: offer to create another one |
| `strengthExercise.unknown` | 422 | `ownExerciseId` | The exercise to add doesn't exist or belongs to another user |
| `strengthSession.notFound` | 404 | `id` | That day has no session. `id` is the date: the one of the path, or `copyFrom` |
| `strengthSessionExercise.notFound` | 404 | `id` | The exercise isn't in that session now: it was removed in another place. Load the session again |
| `strengthSession.futureDate` | 422 | `date` | The date is in the future |
| `strengthSession.dateTooOld` | 422 | `date`, `min` | The date is before 1900-01-01: probably a typing mistake |
| `strengthSession.fixedOrOwn` | 422 | — | Send `exercise` or `ownExerciseId`, not both |
| `strengthSession.exerciseHidden` | 422 | `ownExerciseId`, `name` | That exercise is hidden: show it again first |
| `strengthSession.tooManyExercises` | 422 | `max` | The session already has `max` exercises |
| `strengthSession.setValues` | 422 | `set`, `type` | The set number `set` (from 0) doesn't have exactly the values of its `type` |
| `goal.notFound` | 404 | `id` | The user has no goal yet |
| `goal.profileMissing` | 422 | — | Create the profile first |
| `goal.weightMissing` | 422 | — | Record a weight first |
| `goal.speedNotAllowed` | 422 | — | `MAINTAIN` was sent with `gramsPerWeek` |
| `goal.targetTooLow` | 422 | `min` | The target is below the lowest one for the user (`minTargetKcal` of the suggestion) |
| `goal.startDateNotToday` | 422 | `startDate` | The start date isn't today |
| `goal.beforeCurrent` | 422 | `currentStartDate` | The current goal starts later (for example after a trip): wait until that day |
| `conflict.version` | 409 | `id` | Someone changed it meanwhile; reload |
| `conflict.data` | 409 | — | It conflicts with existing data, for example the same request sent twice; reload |
| `server.error` | 500 | — | Unexpected error |

| Field rule | `args` | Meaning |
|---|---|---|
| `NotNull` | — | Required |
| `NotBlank` | — | Required, and not only spaces |
| `Size` | `min`, `max` | Length of a text, or number of elements of a list |
| `DecimalMin`, `DecimalMax` | `value`, `inclusive` | Lowest and highest value |
| `Min`, `Max` | `value` | Lowest and highest whole number |
| `Digits` | `integer`, `fraction` | Too many digits: `fraction` is the most decimals |

## Profile

Each user has at most one, so its address has no id. After the first login, `GET /profile` answers
`404 profile.notFound`: ask for the data before anything else.

| Endpoint | What it does |
|---|---|
| `GET /profile` | The user's profile |
| `POST /profile` | Creates it (201) |
| `PUT /profile` | Changes all the fields, with `version` |

```json
{ "heightCm": 175.5, "birthDate": "1990-05-20", "sex": "MALE", "activityLevel": "LIGHT_MOVEMENT",
  "machines": ["INBODY"], "skinfoldMethods": ["JACKSON_POLLOCK_3"], "tapeMeasures": true, "version": 0 }
```

- `heightCm`: from 100 to 250, with up to 1 decimal. The user must be 18 or older.
- `sex`: `MALE` or `FEMALE`. Explain that it is only for the calorie formula and the health limits.
- `activityLevel` describes daily life **without exercise**. Say it clearly in the form: exercise is
  recorded apart, and counting it here would count it twice.
- `machines`: the machines the user has (see *Machines*). Required, and it can be empty: then ask only for the
  weight. Removing one only hides it from the form; its history stays.
- `skinfoldMethods` (see *Skinfolds*; it can be empty) and `tapeMeasures` (`true` or `false`) say what else to
  ask for. **Both are required** when creating and updating: without them the answer is a `400`. Like the
  machines, turning one off only hides its form.

| `activityLevel` | Example |
|---|---|
| `MOSTLY_SITTING` | Desk work, little walking |
| `LIGHT_MOVEMENT` | Desk work, housework and some walking |
| `ON_YOUR_FEET` | Waiter, shop assistant |
| `PHYSICAL_WORK` | Farm work, construction |

## Weights

At most one per day. Past days are accepted (from 1900-01-01), future ones aren't.

| Endpoint | What it does |
|---|---|
| `GET /weights` | Newest first. Optional `from` and `to` (dates, both included), and `onlyWithComposition=true` for only the days with a machine |
| `GET /weights/{id}` | One weight |
| `POST /weights` | Creates it (201) |
| `PUT /weights/{id}` | Changes everything, with `version`. **Without `composition`, the machine's values are removed** |
| `DELETE /weights/{id}` | Really deletes it (204): ask the user to confirm |

```json
{ "id": 1, "date": "2026-01-05", "kilos": 80.00, "bmi": 26.1,
  "composition": {
    "machine": "INBODY", "fatKilos": 16.10, "fatPercent": null, "fatFreeKilos": 63.90, "waterLiters": 46.20,
    "proteinKilos": 13.40, "mineralKilos": 4.31, "muscleKilos": 36.00, "visceralFatLevel": 7.0, "restingKcal": 1750.50,
    "waistHipRatio": 0.90, "leanLeftArmKilos": 3.10, "...": "the other arms, legs and trunk",
    "percents": { "fat": 20.1, "fatFree": 79.9, "water": 57.8, "protein": 16.8, "mineral": 5.4, "muscle": 45.0 },
    "addsUp": true },
  "version": 0 }
```

- `kilos`: from 30 to 300, with up to 2 decimals.
- `bmi`: `null` without a profile. Show only the number, never a category.
- `composition`: `null` when the weight doesn't come from a machine. A value the machine didn't give is `null`.

### The machine's values

**The form:** the user chooses one of their machines, and the form shows the fields of `GET /machines`. The
weight the machine printed goes in `kilos`, so it is typed only once. If that day already has a weight, open it
and add the values there.

- Send the fat in `fatKilos` or `fatPercent`. **If `fatPercent` is there, it wins** and `fatKilos` is calculated
  from it: to correct the kilos by hand, send `fatPercent` empty (`null`).
- The answer always has `fatKilos`. `fatPercent` is only there when it was typed; for the history use
  `percents.fat`, which is always there.
- What was read can be sent back as it is: `percents` and `addsUp` are ignored.
- Kilos and liters: from 0.1 to 300, with up to 2 decimals, and never more than `kilos`. `fatPercent`: from 1 to
  75. `visceralFatLevel`: from 1 to 60, with 1 decimal. `restingKcal`: from 500 to 6,000. `waistHipRatio`: from
  0.5 to 2. An error's field is, for example, `composition.fatKilos`.
- **Where the weight is:** when `addsUp` is `true`, show water + protein + minerals + fat = weight, with the
  total. When it is `false`, show the values without a total. The muscle is never a part of that sum: it is
  already inside the water and the protein.
- The percent that InBody prints next to each arm and leg is another thing (a comparison with its ideal), so
  the app doesn't have it.
- `restingKcal` is only information: it doesn't change the calorie target.
- **History:** one line per value with all the machines. When a point's `machine` is different from the previous
  one, mark it: two machines give different numbers, so a jump there may not be a real change.

## Machines

`GET /machines` says which machines exist and the fields of each one, in the order of its printed result. Build
the form from it, and translate each `name`:

```json
[ { "machine": "INBODY", "fields": [ { "name": "waterLiters", "required": false },
                                     { "name": "fatKilos", "required": true } ] } ]
```

- `INBODY`, `SMARTBODY` and `OTHER` (a smart scale at home, or any other one).
- `OTHER` has both `fatKilos` and `fatPercent`, not marked as required: the user fills in at least one.
- The order of this list never changes, but the order of `machines` in the profile can: show the user's machines
  in the order of this list.
- The list is the same for every user and only changes with a new version of the backend.

## Skinfolds

A session of skinfolds measured with a caliper: at most one per day, with the same rules for the date as the
weight. It doesn't need a weight, but it needs the profile.

| Endpoint | What it does |
|---|---|
| `GET /skinfold-methods` | The methods and the folds each one needs, by sex |
| `GET /skinfolds` | Newest first. Optional `from` and `to` (dates, both included) |
| `GET /skinfolds/{id}` | One session |
| `POST /skinfolds` | Creates it (201): `date` and `folds` |
| `PUT /skinfolds/{id}` | Changes everything, with `version`. A fold that isn't sent is removed |
| `DELETE /skinfolds/{id}` | Really deletes it (204): ask the user to confirm |

```json
[ { "method": "JACKSON_POLLOCK_3", "maleFolds": ["chestMm", "abdomenMm", "thighMm"],
    "femaleFolds": ["tricepsMm", "suprailiacMm", "thighMm"] } ]
```

```json
{ "id": 1, "date": "2026-01-05",
  "folds": { "chestMm": 20.0, "axillaMm": null, "tricepsMm": null, "subscapularMm": null, "abdomenMm": 20.0,
             "suprailiacMm": null, "thighMm": 20.0 },
  "results": [ { "method": "JACKSON_POLLOCK_3", "fatPercent": 17.9, "leanPercent": 82.1, "fatKilos": 14.4,
                 "leanKilos": 66.1, "outsideStudyAge": false, "outsideFormula": false } ],
  "weightKilos": 80.50, "weightDate": "2026-01-02", "version": 0 }
```

- **The form:** the folds of the profile's methods for the user's sex, without repeating them. With the 7 folds
  the answer has both methods.
- Folds: from 1 to 100 mm, with up to 1 decimal. An error's field is, for example, `folds.chestMm`.
- `results` has one element for each method with all its folds, also a method that isn't in the profile. It is
  empty after correcting the sex if the folds aren't the right ones: ask for the missing ones.
- `weightKilos` and `weightDate` are the last weight up to that day. Show the date, so the user notices an old
  one. Without a weight they are `null`, and so are `fatKilos` and `leanKilos`.
- `outsideStudyAge`: say that the result is less reliable, because the studies had nobody of that age (men from
  18 to 61, women from 18 to 55).
- `outsideFormula`: the folds are too thick or too thin for the formula, so the four numbers are `null`. Say that
  this method can't give a result.
- "Lean" is everything that isn't fat, not only muscle.
- Nothing calculated is saved: correcting the profile or a weight also changes past results.
- **History:** one line per method, never joined with the other method or with the machines: they give different
  numbers, so a jump wouldn't be a real change.

## Tape measures

At most one record per day, with the same rules for the date as the weight.

| Endpoint | What it does |
|---|---|
| `GET /tape-measures` | Newest first. Optional `from` and `to` (dates, both included) |
| `GET /tape-measures/{id}` | One record |
| `POST /tape-measures` | Creates it (201): `date` and `measures` |
| `PUT /tape-measures/{id}` | Changes everything, with `version`. A measure that isn't sent is removed |
| `DELETE /tape-measures/{id}` | Really deletes it (204): ask the user to confirm |

```json
{ "id": 1, "date": "2026-01-05",
  "measures": { "neckCm": 38.0, "shouldersCm": null, "chestCm": null, "waistCm": 85.5, "hipsCm": 98.0,
                "leftArmCm": 32.0, "rightArmCm": 32.5, "leftForearmCm": null, "rightForearmCm": null,
                "leftThighCm": null, "rightThighCm": null, "leftCalfCm": null, "rightCalfCm": null },
  "waistHipRatio": 0.87, "version": 0 }
```

- Measures: from 10 to 300 cm, with up to 1 decimal. At least one is required. An error's field is, for example,
  `measures.waistCm`.
- The arms are measured relaxed: say it in the form.
- `waistHipRatio`: `null` without the waist or the hips. Show only the number, never a category.

## Foods

The user's list: their own foods and the ones they saved from the USDA. A food is hidden, never deleted.

| Endpoint | What it does |
|---|---|
| `GET /foods` | By name, only the ones that aren't hidden. Optional `name` (part of it, ignoring case and accents) and `active=false` (only the hidden ones) |
| `GET /foods/{id}` | One food |
| `POST /foods` | Creates an own food (201) |
| `PUT /foods/{id}` | Changes everything, with `version` |
| `PATCH /foods/{id}/active` | Hides it or shows it again: `{ "active": false, "version": 0 }` |

```json
{ "id": 1, "name": "Bread", "unit": "G", "amount": 30.00,
  "nutrients": { "kcal": 120.00, "proteinGrams": 3.00, "carbsGrams": 20.50, "fatGrams": 2.50 },
  "per100": { "kcal": 400.0, "proteinGrams": 10.0, "carbsGrams": 68.3, "fatGrams": 8.3 },
  "portions": [ { "name": "1 slice", "amount": 30.00 } ],
  "usda": null, "active": true, "version": 0 }
```

- **The form of a label:** `amount` and `nutrients` are what is printed ("per 30 g: 120 kcal"), without converting.
  `per100` is calculated: show it, never send it.
- `unit`: `G` or `ML`. It can't change while some recipe, the weekly plan or some day has the food. `amount`: from 1 to 1,000. All the numbers have up to 2 decimals.
- The four values are required, and 0 is accepted. **Remind the user to type kcal, not kJ**: many labels have both.
- `name`: up to 200 characters. There is no field for the brand: suggest writing it in the name.
- `portions`: required, from 0 to 30, in the order to show them. `name` up to 100 characters and `amount` from 0.1 to
  5,000, in the food's `unit`. A `PUT` replaces the whole list. An error's field is, for example, `portions[0].name`.
- When the label is "per 30 g", **suggest the portion "1 serving" = 30**, which the user can change or remove. The
  backend doesn't add it.
- `usda`: `null` in an own food. In the others, `{ "fdcId": 2709224, "name": "Banana, raw" }`: show where it comes from
  and its original name. Lock everything except the name and the portions, and send the rest as it was read.

## USDA foods

The search in the USDA's FoodData Central, apart from the user's list: call it only when the user searches there, and
not on every letter (the searches per hour are limited).

| Endpoint | What it does |
|---|---|
| `GET /usda-foods?query=banana&page=0` | Pages of 20, in the USDA's order. `query` from 2 to 100 characters; `page` from 0 to 400. No `size` or `sort`. Symbols are ignored, and less than 2 characters without them give an empty page |
| `POST /usda-foods/{fdcId}/save` | Saves it in the user's list and returns the food (201). Body: `{ "name": "Plátano" }`, or `{}` for the USDA's name |

```json
{ "fdcId": 173944, "name": "Bananas, raw", "collection": "SR Legacy",
  "per100": { "kcal": 89.00, "proteinGrams": 1.09, "carbsGrams": 22.80, "fatGrams": 0.33 },
  "savedFood": { "id": 5, "active": true } }
```

- **The names are only in English.** Say it next to the search, and offer to change the name when saving.
- Always per 100 g, also the liquids. The portions arrive when the food is saved, in English.
- `savedFood`: the user's copy, or `null`. If it is there, offer to open it instead of saving it, or to show it again
  when `active` is `false`.
- A page can have fewer than 20 foods, or none, and not be the last one: the ones without all the values are left out.
  Use `page.totalPages`.
- **The USDA asks to be named as the source:** show "U.S. Department of Agriculture, FoodData Central" with a link to
  https://fdc.nal.usda.gov.

## Recipes

A dish made of the user's foods. A recipe is hidden, never deleted.

| Endpoint | What it does |
|---|---|
| `GET /recipes` | By name, only the ones that aren't hidden, with the values of one serving and without the ingredients. Optional `name` (part of it, ignoring case and accents) and `active=false` (only the hidden ones) |
| `GET /recipes/{id}` | One recipe, with its ingredients |
| `POST /recipes` | Creates it (201) |
| `PUT /recipes/{id}` | Changes everything, with `version` |
| `PATCH /recipes/{id}/active` | Hides it or shows it again: `{ "active": false, "version": 0 }` |

To save one, each ingredient has `amount` **or** `portion`:

```json
{ "name": "Toast", "servings": 2,
  "ingredients": [ { "foodId": 1, "portion": { "name": "1 slice", "quantity": 2 } },
                   { "foodId": 6, "amount": 10 } ] }
```

The answer:

```json
{ "id": 1, "name": "Toast", "servings": 2,
  "ingredients": [
    { "food": { "id": 1, "name": "Bread", "unit": "G", "active": true }, "amount": 60.00,
      "portion": { "name": "1 slice", "quantity": 2.00 },
      "nutrients": { "kcal": 240.0, "proteinGrams": 6.0, "carbsGrams": 41.0, "fatGrams": 5.0 } },
    { "food": { "id": 6, "name": "Butter", "unit": "G", "active": true }, "amount": 10.00, "portion": null,
      "nutrients": { "kcal": 70.0, "proteinGrams": 0.0, "carbsGrams": 0.0, "fatGrams": 8.0 } } ],
  "total": { "kcal": 310.0, "proteinGrams": 6.0, "carbsGrams": 41.0, "fatGrams": 13.0 },
  "perServing": { "kcal": 155.0, "proteinGrams": 3.0, "carbsGrams": 20.5, "fatGrams": 6.5 },
  "active": true, "version": 0 }
```

- An item of the list has only `id`, `name`, `servings`, `perServing`, `active` and `version`.
- `name`: up to 200 characters. `servings`: a whole number from 1 to 100.
- `ingredients`: from 1 to 50, in the order to show them. The same food can be there twice. A `PUT` replaces the whole
  list. An error's field is, for example, `ingredients[0].portion.quantity`.
- `amount`: from 0.1 to 5,000, in the food's `unit`. `portion`: the name of one of the food's portions, and a `quantity`
  from 0.1 to 100. Both with up to 2 decimals.
- **When editing,** send `portion` back if it isn't `null`, without `amount`. The backend calculates the amount.
- **If a portion of a food changes,** its recipes keep their amount until they are saved again. A save calculates all the
  portions again, so tell the user when an amount changed.
- **A hidden food** (`food.active` is `false`) can stay in the recipe, with another amount too. Mark it, and don't offer
  hidden foods when adding an ingredient.
- The values are always calculated from the foods: correcting a food changes its recipes at once. Only the answer is
  rounded, so the ingredients can add up to a bit more or less than `total`.

## Weekly plan

What the user expects to eat and the exercise they expect to do, the same every week. Each user has one, so its address has no id. It needs the profile.

| Endpoint | What it does |
|---|---|
| `GET /plan` | The complete week, with the values of each item, meal and day, and the target of the current goal |
| `PUT /plan/{day}` | Saves one complete day (`MONDAY` to `SUNDAY`) and returns it, as in `days` |
| `POST /plan/{day}/copy` | Replaces other days with a copy of that one, as it is saved, and returns the complete week |

```json
{ "targetKcal": 1950, "kilos": 80.00, "weightDate": "2026-01-05", "outsideStudyAge": false,
  "days": [
  { "day": "MONDAY", "version": 0,
    "meals": [
      { "id": 1, "name": "BREAKFAST",
        "items": [
          { "food": { "id": 1, "name": "Bread", "unit": "G", "active": true }, "amount": 60.00,
            "portion": { "name": "1 slice", "quantity": 2.00 }, "recipe": null, "servings": null,
            "nutrients": { "kcal": 240.0, "proteinGrams": 6.0, "carbsGrams": 41.0, "fatGrams": 5.0 } },
          { "food": null, "amount": null, "portion": null,
            "recipe": { "id": 1, "name": "Toast", "active": true }, "servings": 0.50,
            "nutrients": { "kcal": 77.5, "proteinGrams": 1.5, "carbsGrams": 10.3, "fatGrams": 3.3 } } ],
        "total": { "kcal": 317.5, "proteinGrams": 7.5, "carbsGrams": 51.3, "fatGrams": 8.3 } } ],
    "total": { "kcal": 317.5, "proteinGrams": 7.5, "carbsGrams": 51.3, "fatGrams": 8.3 },
    "exercises": [ { "exercise": "RUNNING", "level": "KMH_10", "minutes": 30, "kcal": 332 } ],
    "exerciseKcal": 332 } ] }
```

To save that day:

```json
{ "version": 0,
  "meals": [ { "mealId": 1, "items": [ { "foodId": 1, "portion": { "name": "1 slice", "quantity": 2 } },
                                       { "recipeId": 1, "servings": 0.5 } ] } ],
  "exercises": [ { "exercise": "RUNNING", "level": "KMH_10", "minutes": 30 } ] }
```

To copy it (at least one day; a repeated one counts once):

```json
{ "days": ["TUESDAY", "FRIDAY"] }
```

- `days` always has the seven days, from Monday to Sunday, and each day all the meals, in order, also the empty ones.
- `version` is `null` when the day was never saved: send it back like any other one. A 409 has the day in `args.id`.
- **A `PUT` replaces the complete day:** a meal that isn't sent stays empty. `meals` and `exercises` are always
  required: `{ "meals": [], "exercises": [], "version": 0 }` empties the day.
- `name` of a meal: `BREAKFAST`, `LUNCH`, `DINNER` or `SNACK`. Translate them. The user can't change the meals yet, but a
  later version will allow it: use `id`, and show any other name as it is.
- **An item** is a food with `amount` **or** `portion`, with the same rules as an ingredient (see *Recipes*), or a recipe
  with `servings`: from 0.1 to 100, with up to 2 decimals. Send only the fields of its kind. The order is kept, and the
  same food or recipe can be there twice.
- From 0 to 30 items in a meal. An error's field is, for example, `meals[0].items[2].servings`.
- **When editing,** send `portion` back if it isn't `null`, without `amount`.
- **If a portion of a food changes,** each day keeps its amount until that day is saved again.
- **What is hidden** (`active` is `false`) can stay in the day that has it. Mark it, and don't offer hidden foods or
  recipes when adding. To copy it to a day that doesn't have it, show it again first.
- **Exercises:** from 0 to 10 in a day, with the names, levels and minutes of *Exercises*, in the order sent. The same one
  can be there twice. An error's field is, for example, `exercises[2].minutes`.
- **The calories of the exercises** use the user's last weight: show `kilos` and `weightDate`. Without any weight, those two
  and every `kcal` and `exerciseKcal` are `null`, and it is not an error: ask for the weight. `outsideStudyAge` uses
  today's age; it means the same as in the estimate.
- **`targetKcal`** is the target of the current goal, `null` without a goal. It doesn't include exercise: show both
  separately, and never add or subtract them. `total` is only the food.
- **A copy** takes the meals and the exercises as they are saved, so save the open form first. It keeps the amounts of the
  portions, and copying an empty day empties the others. The days are replaced without asking for their version: ask
  the user to confirm. With any error nothing is copied, to any day. A hidden food or recipe is only accepted if
  the other day already has it. A 409 means that someone changed one of those days at the same moment: reload.
- Correcting a food or a recipe changes the plan at once. Only the answer is rounded, so the items can add up to a bit
  more or less than `total`.

## Daily record

What the user really had each day. A day copies the meals and the exercises of the plan when it is opened, and the user
confirms, changes or skips each thing, or adds others. **Only what is confirmed counts.** It needs the profile.

| Endpoint | What it does |
|---|---|
| `PUT /days/{date}` | Opens the day, without a body. The first time it copies the plan (201); after that it changes nothing (200) |
| `GET /days/{date}` | The day, only if it was opened. It never opens it |
| `PUT /days/{date}/items/{id}` | Confirms an item, changes its amount, skips it or takes its answer back |
| `PATCH /days/{date}/items` | The same answer for several items: a whole meal, or the whole day |
| `POST /days/{date}/items` | Adds something that wasn't planned, already confirmed (201) |
| `DELETE /days/{date}/items/{id}?version=0` | Deletes something the user added |
| `PUT`, `PATCH`, `POST` and `DELETE /days/{date}/exercises...` | The same four actions with the exercises |
| `PUT /days/{date}/watch` | Types or changes the active calories of the watch |
| `DELETE /days/{date}/watch?version=1` | Removes them |
| `POST /days/{date}/copy-plan` | Replaces what is planned with the plan as it is now, without a body |

All of them answer with the complete day. This one has a changed amount, something pending and something
added, in the meals and in the exercises, and the calories of the watch:

```json
{ "date": "2026-01-05", "activityLevel": "LIGHT_MOVEMENT", "recorded": true,
  "meals": [
    { "id": 1, "name": "BREAKFAST",
      "items": [
        { "id": 1, "status": "CONFIRMED", "version": 1,
          "food": { "id": 1, "name": "Bread", "unit": "G", "active": true }, "recipe": null,
          "planned": { "amount": 60.00, "portion": { "name": "1 slice", "quantity": 2.00 }, "servings": null },
          "actual": { "amount": 90.00, "portion": { "name": "1 slice", "quantity": 3.00 }, "servings": null },
          "nutrients": { "kcal": 360.0, "proteinGrams": 9.0, "carbsGrams": 61.5, "fatGrams": 7.5 } },
        { "id": 2, "status": "PENDING", "version": 0,
          "food": null, "recipe": { "id": 1, "name": "Toast", "active": true },
          "planned": { "amount": null, "portion": null, "servings": 0.50 }, "actual": null,
          "nutrients": { "kcal": 77.5, "proteinGrams": 1.5, "carbsGrams": 10.3, "fatGrams": 3.3 } },
        { "id": 3, "status": "CONFIRMED", "version": 0,
          "food": { "id": 2, "name": "Butter", "unit": "G", "active": true }, "recipe": null,
          "planned": null, "actual": { "amount": 5.00, "portion": null, "servings": null },
          "nutrients": { "kcal": 35.0, "proteinGrams": 0.0, "carbsGrams": 0.0, "fatGrams": 4.0 } } ],
      "total": { "kcal": 395.0, "proteinGrams": 9.0, "carbsGrams": 61.5, "fatGrams": 11.5 } } ],
  "total": { "kcal": 395.0, "proteinGrams": 9.0, "carbsGrams": 61.5, "fatGrams": 11.5 },
  "exercises": [
    { "id": 1, "status": "CONFIRMED", "exercise": "RUNNING", "level": "KMH_10", "plannedMinutes": 30, "minutes": 45,
      "kcal": 498, "kcalTyped": false, "version": 1 },
    { "id": 2, "status": "PENDING", "exercise": "WALKING", "level": "SLOW", "plannedMinutes": 60, "minutes": null,
      "kcal": 144, "kcalTyped": false, "version": 0 },
    { "id": 3, "status": "CONFIRMED", "exercise": "YOGA", "level": "HATHA", "plannedMinutes": null, "minutes": 60,
      "kcal": 120, "kcalTyped": true, "version": 0 } ],
  "exerciseKcal": null, "outsideStudyAge": false, "watch": { "activeKcal": 650, "version": 1 } }
```

**The body of each action:**

| Action | Request | Body |
|---|---|---|
| Confirm as planned | `PUT /days/2026-01-05/items/1` | `{ "status": "CONFIRMED", "version": 0 }` |
| Confirm another amount, or change it later | `PUT /days/2026-01-05/items/1` | `{ "status": "CONFIRMED", "portion": { "name": "1 slice", "quantity": 3 }, "version": 0 }` |
| The same, in grams or ml | `PUT /days/2026-01-05/items/1` | `{ "status": "CONFIRMED", "amount": 90, "version": 0 }` |
| The same, in a recipe | `PUT /days/2026-01-05/items/2` | `{ "status": "CONFIRMED", "servings": 1.5, "version": 0 }` |
| Skip | `PUT /days/2026-01-05/items/1` | `{ "status": "SKIPPED", "version": 0 }` |
| Undo (confirmed or skipped) | `PUT /days/2026-01-05/items/1` | `{ "status": "PENDING", "version": 1 }` |
| Confirm a whole meal (or skip it, or undo it) | `PATCH /days/2026-01-05/items` | `{ "status": "CONFIRMED", "items": [ { "id": 1, "version": 0 }, { "id": 2, "version": 0 } ] }` |
| Add a food | `POST /days/2026-01-05/items` | `{ "mealId": 1, "item": { "foodId": 2, "amount": 5 } }` |
| Add a recipe | `POST /days/2026-01-05/items` | `{ "mealId": 1, "item": { "recipeId": 1, "servings": 1 } }` |

| Confirm an exercise as planned | `PUT /days/2026-01-05/exercises/1` | `{ "status": "CONFIRMED", "version": 0 }` |
| Confirm other minutes, or change them later | `PUT /days/2026-01-05/exercises/1` | `{ "status": "CONFIRMED", "minutes": 45, "version": 0 }` |
| Correct its calories | `PUT /days/2026-01-05/exercises/1` | `{ "status": "CONFIRMED", "kcal": 400, "version": 1 }` |
| Go back to the estimate | `PUT /days/2026-01-05/exercises/1` | `{ "status": "CONFIRMED", "estimate": true, "version": 2 }` |
| Skip an exercise | `PUT /days/2026-01-05/exercises/2` | `{ "status": "SKIPPED", "version": 0 }` |
| Undo an exercise (confirmed or skipped) | `PUT /days/2026-01-05/exercises/2` | `{ "status": "PENDING", "version": 1 }` |
| Confirm several exercises (or skip them, or undo them) | `PATCH /days/2026-01-05/exercises` | `{ "status": "CONFIRMED", "items": [ { "id": 1, "version": 0 }, { "id": 2, "version": 0 } ] }` |
| Add an exercise, with its estimate | `POST /days/2026-01-05/exercises` | `{ "exercise": "YOGA", "level": "HATHA", "minutes": 60 }` |
| Add an exercise with its calories | `POST /days/2026-01-05/exercises` | `{ "exercise": "YOGA", "level": "HATHA", "minutes": 60, "kcal": 120 }` |
| Type or change the calories of the watch | `PUT /days/2026-01-05/watch` | `{ "activeKcal": 650, "version": 0 }` |

- **Opening:** use `PUT` when the user goes to a day; repeating it, or sending it twice at once, is safe. Don't load the
  days next to it in advance with `PUT`: each one would be saved.
- **The date** is the day of the user's device. The server doesn't know the time zone, so it accepts a date that is already
  today somewhere in the world: in Spain, tomorrow is accepted from 11:00 (12:00 in summer). Never offer tomorrow.
  A day left open after midnight is still its own day: ask for the new one.
- **`recorded`** is `false` until something is confirmed, skipped or added, and again if all of it is undone or deleted.
  The calories of the watch don't change it.
- **`total`**, of a meal and of the day, only counts what is confirmed.
- **`planned`** is `null` in what the user added: offer to delete it, not to skip or undo it. **`actual`** is `null` in what isn't
  confirmed.
- **`nutrients`** are the ones of `actual`, or of `planned` if it isn't confirmed: show them as "not counted".
- **What is confirmed doesn't change:** it keeps the name and the values of that moment, also when the food, the recipe or the plan
  changes. `active` is the current one. What isn't confirmed shows the current name and values, and can always be
  confirmed, also if it is hidden.
- **Changing the amount** of something confirmed uses its saved values. Undoing it and confirming it again takes the current
  ones: say so if the user wants the corrected values.
- **Portions:** the one of the item keeps its size (`amount` divided by `quantity`), also if the food has changed it or doesn't
  have it now. In the form, offer it with that size, and the other portions of the food with their current one.
- **Versions** are in each item, so answers to different items never conflict: no need to wait for the previous one. Wait only
  between two answers to the same item. When several are on the way, their answers can arrive in another order: keep the
  item with the highest `version`, or load the day again after the last one.
- **Several items at once** are all changed, or none. What already has an answer keeps it, whatever its version, and what the
  user added stays. Undoing needs the last versions, because it deletes answers: otherwise it is a 409.
- **Confirming the whole day** is two requests with the same body: `PATCH .../items` with all the items of all the
  meals, and `PATCH .../exercises` with all the exercises. Both can be sent at once, and each is all or nothing. They
  are separate so an exercise without a weight never stops the foods: then only the second one gives
  `day.weightMissing`. Skip the one that would have an empty list. Show the day again with a `GET` when both end.
- **Copying the plan again** is only possible while `recorded` is `false`. The items and the exercises get other ids,
  and the calories of the watch stay. A day opened before the exercises existed gets them in this way; if it is
  already recorded, the user can add them.
- The user can add up to 30 items to each meal, and answer up to 300 at once. The amounts have the limits of the plan.
  An error's field is, for example, `item.servings`. The exercises have up to 10 added in a day, the minutes of the
  plan and from 1 to 5,000 kcal; the watch, from 1 to 10,000 kcal.

**The exercises:**

- They follow the same rules as the items: pending, confirmed or skipped, a version in each one, what has an answer keeps
  it, and what the user added is only deleted. Another exercise or level than the planned one: skip it and add the other.
- **What isn't sent stays as it is.** The first time, without `minutes`, they are the planned ones. After that,
  correcting only `kcal` keeps the minutes, and changing only `minutes` keeps the typed calories.
- **`kcalTyped`** tells typed calories (`true`) from an estimate (`false`): mark the estimates, for example with "≈".
  Changing the minutes calculates an estimate again, with the weight it was confirmed with. Typed calories don't change:
  when the minutes change, tell the user that they stay, and offer to type others or to go back to the estimate.
- **`kcal`** is `null` only in a pending or skipped exercise when the user has no weight up to that day. To confirm
  it, ask for the calories, or for a weight. In the form, `GET /exercises/estimate` shows the estimate before saving.
- **`outsideStudyAge`**: as in *Exercises*, with the age of that day. It is only about the estimates.
- **`exerciseKcal`** only counts the confirmed ones. `total` never includes the exercises.

**The watch:**

- `activeKcal` is the number of active calories that the watch shows for the complete day, without the resting ones.
  It can be typed the same day or later.
- **It replaces the calories of the exercises,** because it already includes them: then `exerciseKcal` is `null`. Keep
  showing the exercises, with their `kcal` marked as "included in the watch". Removing it brings `exerciseKcal` back.
- Its `version` is only its own: answering foods or exercises doesn't change it, and the watch doesn't change theirs.
  Send always the last one, also the first time (it isn't always 0: it goes up when the calories are changed or
  removed). If another device changed them meanwhile, it is a 409.

## Exercises

A fixed list of exercises, each with its levels. It is the same for every user and only changes with a new version of
the backend.

| Endpoint | What it does |
|---|---|
| `GET /exercises` | The exercises and their levels, in the order to show them, and the source to cite. Without pages |
| `GET /exercises/estimate?exercise=RUNNING&level=KMH_10&minutes=30&date=2026-01-10` | Calculates the calories. Saves nothing. The four parameters are required |

```json
{ "source": { "name": "2024 Adult Compendium of Physical Activities",
              "url": "https://pacompendium.com/adult-compendium/" },
  "exercises": [ { "exercise": "WALKING", "levels": [ { "name": "SLOW", "met": 2.8, "code": "17152" } ] } ] }
```

```json
{ "exercise": "RUNNING", "level": "KMH_10", "minutes": 30, "date": "2026-01-10", "kcal": 332, "kilos": 80.00,
  "weightDate": "2026-01-05", "outsideStudyAge": false }
```

- **Translate the names,** and show what each level means (the table below). The same level name can mean another thing
  in another exercise. When the only level is `GENERAL`, don't ask for the level.
- `minutes`: a whole number from 1 to 600. `date`: the day of the exercise, never in the future. An unknown
  `exercise` or wrong `minutes` give a 400 `request.invalid`.
- `kcal` is only what the exercise **adds** to resting, so it is lower than in other apps. It is an estimate: say it.
- It uses the last weight up to `date`. Show `weightDate`, so the user notices if it is old.
- `outsideStudyAge`: the user was younger than 19 or older than 59 that day. Say that the number is less reliable.
- **How to cite:** show `source.name` with a link to `source.url` where the exercises are. The Compendium asks not to
  change its values: show `met` as it arrives. `code` is the activity's number there.

| `exercise` | Levels |
|---|---|
| `WALKING` | `SLOW`: 3.2 to 3.9 km/h<br>`NORMAL`: 4.5 to 5.5 km/h<br>`FAST`: 5.6 to 6.3 km/h<br>`VERY_FAST`: 6.4 to 7.1 km/h<br>`UPHILL`: A slope of 1 to 5%, without a load |
| `HIKING` | `GENERAL`: Fields and hills, normal pace, without a load |
| `RUNNING` | `JOGGING`: At the user's own pace<br>`KMH_8`: 8 km/h<br>`KMH_9`: 9 km/h<br>`KMH_10`: 10 km/h<br>`KMH_11`: 11 km/h<br>`KMH_12`: 12 km/h<br>`KMH_13`: 13 km/h |
| `CYCLING` | `EASY`: Less than 16 km/h<br>`LIGHT`: 16 to 19 km/h<br>`MODERATE`: 19 to 22 km/h<br>`FAST`: 22.5 to 25.5 km/h<br>`MOUNTAIN`: Mountain bike |
| `STATIONARY_BIKE` | `LIGHT`: About 50 watts<br>`MODERATE`: About 60 watts<br>`HARD`: 200 to 229 watts<br>`SPINNING_CLASS`: A class |
| `ELLIPTICAL` | `MODERATE`: Moderate effort<br>`HARD`: Vigorous effort |
| `ROWING_MACHINE` | `MODERATE`: Less than 100 watts<br>`HARD`: 100 to 149 watts |
| `STAIR_MACHINE` | `GENERAL`: Any pace |
| `STRENGTH_TRAINING` | `NORMAL`: Several exercises, 8 to 15 repetitions<br>`HARD`: Powerlifting or bodybuilding, vigorous effort |
| `BODYWEIGHT_EXERCISES` | `LIGHT`: Crunches, plank<br>`MODERATE`: Push-ups, pull-ups, lunges<br>`HARD`: The same with vigorous effort, burpees, jumping jacks |
| `CIRCUIT_TRAINING` | `LIGHT`: Light effort<br>`MODERATE`: Moderate effort |
| `HIIT` | `MODERATE`: Moderate effort<br>`HARD`: Vigorous effort: burpees, squat jumps, Tabata |
| `JUMP_ROPE` | `GENERAL`: Any pace |
| `AEROBICS` | `LOW_IMPACT`: Without jumps<br>`HIGH_IMPACT`: With jumps |
| `ZUMBA` | `GENERAL`: A class |
| `PILATES` | `GENERAL`: Any kind |
| `YOGA` | `HATHA`: Slow, holding the poses<br>`POWER`: Faster and harder |
| `STRETCHING` | `GENERAL`: Mild |
| `SWIMMING` | `SLOW`: Freestyle, slow<br>`FAST`: Freestyle, vigorous effort |
| `SOCCER` | `CASUAL`: For fun<br>`COMPETITIVE`: A competition |
| `BASKETBALL` | `CASUAL`: Without a game<br>`GAME`: A game |
| `TENNIS` | `DOUBLES`: Two against two<br>`SINGLES`: One against one |
| `BOXING` | `PUNCHING_BAG`: Punching bag<br>`SPARRING`: Against another person |

## Strength exercises

The exercises of the strength sessions (bench press, squat...). **They aren't the ones of *Exercises*,** which are
activities with minutes and calories for the plan and the daily record. These never have calories.

| Endpoint | What it does |
|---|---|
| `GET /strength-exercises` | All of them: the 50 fixed ones and the user's own ones. Without pages or filters |
| `POST /strength-exercises` | Creates an own one (201) |
| `PUT /strength-exercises/{id}` | Changes an own one: its name, group and type |
| `PATCH /strength-exercises/{id}/active` | Hides an own one or shows it again: `{ "active": false, "version": 0 }`. They are never deleted |
| `GET /strength-exercises/history` | What was done of one exercise: see *Strength sessions* |

```json
{ "fixed": [ { "exercise": "BENCH_PRESS", "muscleGroup": "CHEST", "type": "WEIGHT", "lastUsed": "2026-01-05" } ],
  "own": [ { "id": 1, "name": "Zercher squat", "muscleGroup": "LEGS", "type": "WEIGHT", "active": true, "version": 0,
             "lastUsed": null } ] }
```

To create one: `{ "name": "Zercher squat", "muscleGroup": "LEGS", "type": "WEIGHT" }`. To change it, the same with its
`version`. Both answer with the own one, as in the list but without `lastUsed`.

- **`lastUsed`** is the day of the last session with some done set of the exercise, or `null`.
- **`type`** is what each set records: `WEIGHT` kilos and repetitions, `BODY_WEIGHT` only repetitions, `TIME` seconds.
- **`fixed`** comes in the order to show it, group by group, and is the same for every user. Translate `exercise` with the
  table below, and `muscleGroup`: both come in every exercise, so the groups don't need another request.
- **`own`** has the names as the user typed them, also the hidden ones (`active: false`): show those only in the page to
  manage them. They come by name: mix them with the fixed ones of their group, in the order of the user's language.
- **The search is in the frontend,** because only it knows the translated names. Ignore case and accents. The list is always
  complete and small (the user can have up to 200 own ones), so one request is enough for the search, the groups and
  the page of the own ones.
- **The names of the own ones don't repeat,** hidden ones too. But the backend doesn't know the translated names, so it accepts
  an own one with the name of a fixed one. Before saving, compare the name with the fixed ones, and offer the fixed one if
  it is the same: with two, the history would be split.
- The name has up to 100 characters. Two equal requests at once: the second one can give `conflict.data`.
- **The type can't change once some session has the exercise** (`strengthExercise.typeInUse`). The name and the group can,
  also for the past.

| `muscleGroup` | `exercise` |
|---|---|
| `CHEST` | `BENCH_PRESS`: Bench press<br>`INCLINE_BENCH_PRESS`: Incline bench press<br>`DUMBBELL_BENCH_PRESS`: Dumbbell bench press<br>`INCLINE_DUMBBELL_PRESS`: Incline dumbbell press<br>`CHEST_PRESS_MACHINE`: Chest press machine<br>`CABLE_FLY`: Cable fly<br>`PUSH_UP`: Push-up (`BODY_WEIGHT`)<br>`DIP`: Dip (`BODY_WEIGHT`) |
| `BACK` | `DEADLIFT`: Deadlift<br>`BARBELL_ROW`: Barbell row<br>`DUMBBELL_ROW`: Dumbbell row<br>`SEATED_CABLE_ROW`: Seated cable row<br>`LAT_PULLDOWN`: Lat pulldown<br>`T_BAR_ROW`: T-bar row<br>`PULL_UP`: Pull-up (`BODY_WEIGHT`)<br>`CHIN_UP`: Chin-up (`BODY_WEIGHT`)<br>`BACK_EXTENSION`: Back extension (`BODY_WEIGHT`) |
| `LEGS` | `SQUAT`: Squat<br>`FRONT_SQUAT`: Front squat<br>`LEG_PRESS`: Leg press<br>`HACK_SQUAT`: Hack squat<br>`ROMANIAN_DEADLIFT`: Romanian deadlift<br>`LUNGE`: Lunge<br>`BULGARIAN_SPLIT_SQUAT`: Bulgarian split squat<br>`LEG_EXTENSION`: Leg extension<br>`LEG_CURL`: Leg curl<br>`HIP_THRUST`: Hip thrust<br>`STANDING_CALF_RAISE`: Standing calf raise<br>`SEATED_CALF_RAISE`: Seated calf raise<br>`HIP_ABDUCTION_MACHINE`: Hip abduction machine |
| `SHOULDERS` | `OVERHEAD_PRESS`: Overhead press<br>`DUMBBELL_SHOULDER_PRESS`: Dumbbell shoulder press<br>`SHOULDER_PRESS_MACHINE`: Shoulder press machine<br>`LATERAL_RAISE`: Lateral raise<br>`FRONT_RAISE`: Front raise<br>`REAR_DELT_FLY`: Rear delt fly<br>`FACE_PULL`: Face pull |
| `ARMS` | `BARBELL_CURL`: Barbell curl<br>`DUMBBELL_CURL`: Dumbbell curl<br>`HAMMER_CURL`: Hammer curl<br>`PREACHER_CURL`: Preacher curl<br>`TRICEPS_PUSHDOWN`: Triceps pushdown<br>`OVERHEAD_TRICEPS_EXTENSION`: Overhead triceps extension<br>`SKULL_CRUSHER`: Skull crusher<br>`CLOSE_GRIP_BENCH_PRESS`: Close-grip bench press |
| `CORE` | `CABLE_CRUNCH`: Cable crunch<br>`CRUNCH`: Crunch (`BODY_WEIGHT`)<br>`HANGING_LEG_RAISE`: Hanging leg raise (`BODY_WEIGHT`)<br>`PLANK`: Plank (`TIME`)<br>`SIDE_PLANK`: Side plank (`TIME`) |

Without a mark, the type is `WEIGHT`. The fixed ones never change their type.

## Strength sessions

What was done in the gym: one session per day, with its exercises in order, and each with its sets.

| Endpoint | What it does |
|---|---|
| `GET /strength-sessions?page=0&size=20` | The sessions, newest first, each with its exercises. `sort` isn't used |
| `GET /strength-sessions/{date}` | One session. `404` if that day has none |
| `PUT /strength-sessions/{date}` | Creates it empty, today or in the past (201). No body |
| `PUT /strength-sessions/{date}?copyFrom=2025-12-29` | Creates it with the exercises and sets of another day's session, all as not done |
| `DELETE /strength-sessions/{date}?version=4` | Deletes it with everything in it (204). There is no way back: ask first |
| `POST /strength-sessions/{date}/exercises` | Adds an exercise at the end, without sets (201): `{ "exercise": "BENCH_PRESS" }` or `{ "ownExerciseId": 1 }` |
| `PUT /strength-sessions/{date}/exercises/{id}/sets` | Saves **all** the sets of one exercise, in their order |
| `DELETE /strength-sessions/{date}/exercises/{id}?version=1` | Removes an exercise with its sets |
| `PUT /strength-sessions/{date}/order` | The order of the exercises: `{ "exerciseIds": [12, 10, 11] }`, all of them |
| `GET /strength-exercises/history?exercise=BENCH_PRESS&from=2025-10-05` | What was done of one exercise since a day. For an own one, `ownExerciseId=1` |

`{date}` is the day of the device. **Every change answers with the complete session,** as `GET` does:

```json
{ "date": "2026-01-05", "volume": 480.00, "version": 4,
  "exercises": [ {
    "id": 10, "version": 1,
    "exercise": { "exercise": "BENCH_PRESS", "ownExerciseId": null, "name": null, "muscleGroup": "CHEST",
                  "type": "WEIGHT", "active": true },
    "sets": [ { "kilos": 40.00, "repetitions": 10, "seconds": null, "warmUp": true, "done": true },
              { "kilos": 60.00, "repetitions": 8, "seconds": null, "warmUp": false, "done": true },
              { "kilos": 60.00, "repetitions": 8, "seconds": null, "warmUp": false, "done": false } ],
    "volume": 480.00,
    "best": { "kilos": 60.00, "repetitions": 8, "seconds": null, "warmUp": false, "done": true },
    "last": { "date": "2025-12-29",
              "sets": [ { "kilos": 57.50, "repetitions": 8, "seconds": null, "warmUp": false, "done": true } ] } } ] }
```

- **Which exercise:** a fixed one has the code in `exercise`, and the others have `ownExerciseId` and `name`, always the
  current one. An exercise is only once in a session: to do it again, add sets to it.
- **The sets:** `{ "sets": [ { "kilos": 60, "repetitions": 8, "warmUp": false, "done": true } ], "version": 1 }`, with the
  `version` of the exercise. `warmUp` and `done` always go. The values are only the ones of the `type`: kilos (0 to 500, up to 2
  decimals) and repetitions (1 to 200), only repetitions, or seconds (1 to 3,600). A set that isn't done needs them too, so
  don't send a set that still has no numbers. Up to 20 sets, and 30 exercises in a session.
- **Dumbbells:** the kilos are the printed ones, of one dumbbell. Nothing multiplies them.
- **`volume`** is kilos × repetitions. Only the done sets count, without the warm-up ones. It is `null` in an exercise without
  kilos, which adds nothing to the one of the session.
- **`best`** is the set with most kilos, then with most repetitions or seconds, with the same rule. `null` if there is none.
- **`last`** is the last session before this one with some done set of the exercise, with its done sets. `null` if there is none.
  Warm-up sets come too, marked: "60 kg × 8, 8, 7" is without them.
- **A hidden own exercise** (`active: false`) stays in its sessions, can be changed there and is copied with them, but can't
  be added to others.

The list has less: `{ "date", "exercises": [ { "exercise", "ownExerciseId", "name", … } ], "doneSets": 12, "volume": 4200.00 }`.
`doneSets` counts the warm-up ones too. **It also has the sessions without done sets,** with `doneSets` 0, so the user can open or
delete them.

The history is `{ "exercise": { … }, "sessions": [ { "date", "sets", "best", "volume" } ] }`, newest first and without pages. It only
has the sessions with some done set of the exercise, and only those sets, also the warm-up ones with their mark. A point of the
chart can be missing: `best` is `null` if all were warm-up sets, and `volume` if the exercise has no kilos.

**With a bad connection.** Repeating a request is always harmless, so after a failure send **the same one** again:

- `PUT /strength-sessions/{date}` and adding an exercise: if it is already there nothing changes, and the answer is `200`
  instead of `201`. That is also the answer if another place created the session: `copyFrom` isn't used then, so show what comes.
- The sets: if they are already saved like that, the answer is `200` also with the old `version`.
- Removing something that isn't there is a `404`: take it as done.

**What conflicts.** The `version` of an exercise is only of its sets:

- **Different exercises never conflict,** and the order never conflicts with the sets. Their requests can go at the same time.
- **Two sets of the same exercise** go in the same request, so **save one at a time per exercise**: keep the second tap, and send it
  when the first answer arrives, with its `version`. If the first one failed, repeat it before sending anything else.
- **`409` on the sets or when removing an exercise:** it was changed in another place. Load the session, put the user's last change
  on the sets that come, and offer "Try again". Never send the old list with the new `version`: it would delete the other change.
  Put the change in the same position. If that set is already like the change, there is nothing to send: it was saved and only
  its answer was lost. If another place put a different set there, add the user's at the end.
- **`409` on the order:** an exercise was added or removed in another place. Load the session and let the user move it again. Two orders
  at once don't conflict: the last one stays.
- **`409` when deleting the session:** something changed since it was loaded, also a set. Load it and ask again.
- **Answers can arrive in another order.** The `version` of the session goes up with every change, so ignore an answer with a lower
  one than the one on the screen, and keep the taps that aren't saved yet.

## Goals

A goal has a type, a speed and a daily calorie target. It is never edited or deleted: a change is a new goal
that starts today. Sending another one on the same day replaces it.

| Endpoint | What it does |
|---|---|
| `GET /goals/suggestion?type=LOSE&gramsPerWeek=250` | Calculates a target. Saves nothing |
| `POST /goals` | Saves a new goal, or replaces today's (201) |
| `GET /goals/current` | The current goal |
| `GET /goals` | The history, newest first (`startDate`) |

**The screen:** the user chooses the type and the speed, sees the suggestion, accepts or changes the target,
and saves. Ask for the profile and a weight first: without them the suggestion answers `422`.

- `type`: `LOSE`, `MAINTAIN` or `GAIN`.
- `gramsPerWeek`: a whole number from 50 to 900, 250 if it isn't sent. Never send it with `MAINTAIN`.
- `targetKcal`: a whole number, from the `minTargetKcal` of the suggestion to 6,000. It is the target of the
  fastest loss (900 g per week), and never below 1,200 kcal for women or 1,500 for men.
- `startDate`: today, on the user's device.

```json
{ "type": "LOSE", "gramsPerWeek": 500, "burnedKcal": 1700, "targetKcal": 1200, "minTargetKcal": 1200,
  "limited": true, "expectedGramsPerWeek": -450, "kilos": 60.00, "weightDate": "2026-01-05" }
```

- `burnedKcal` is the resting calories and daily movement, **without exercise**.
- `limited`: a limit changed the suggestion. Explain it with `expectedGramsPerWeek`, the change in weight to
  expect (negative = lose, positive = gain): "You asked for 500 g per week. With the lowest safe target it
  will be about 450 g". If the goal is `LOSE` and it is 0 or more, say that no weight loss is expected.
- Show `weightDate`, so the user notices if the last weight is old.

`GET /goals/current` also has `minTargetKcal` (here only the 1,200 or 1,500 kcal) and `belowLimit`. When
`belowLimit` is `true` (the user corrected their sex in the profile), ask for a new target.

After a new weight, the target doesn't change. Show the new suggestion next to it. They are numbers and a
comparison, never medical advice.

## Balance

What the user ate and burned, by day and by week. It only reads: it never opens a day, and nothing of it is saved,
so correcting an old weight or answering an old day changes its week. Load it again after any change.

| Endpoint | What it does |
|---|---|
| `GET /balance/days/{date}?today=2026-01-14` | One day, also the current one |
| `GET /balance/weeks?today=2026-01-14&page=0&size=20` | The weeks, newest first: the current one is always the first |
| `GET /balance/weeks/{monday}?today=2026-01-14` | One week with its seven days |
| `GET /balance/latest?today=2026-01-14` | The last complete week with its result, and the target it gives for the current goal |

- **`today`** is always required: the date of the user's device at that moment, never one saved before. The server
  doesn't know the time zone, and with it "in progress" changes at the user's midnight. To ask for the current day
  or week, use the same date (and its Monday).

**A day** (`GET /balance/days/2026-01-05?today=2026-01-14`):

```json
{ "date": "2026-01-05", "counts": true, "notes": [], "pendingFoods": 0, "pendingExercises": 0,
  "eaten": { "kcal": 2010, "proteinGrams": 120.5, "carbsGrams": 210.0, "fatGrams": 70.2 },
  "targetKcal": 2050, "burned": { "kcal": 2918, "restingKcal": 1724, "movementKcal": 862, "exerciseKcal": 332, "activeKcal": null },
  "differenceKcal": -908 }
```

- **`eaten`** only has what is confirmed. It is `null` when the day was never opened, and 0 when nothing is
  confirmed.
- **`burned`** is resting + daily movement + exercise, or resting + the active calories of the watch (`activeKcal`),
  which already include the other two: then `movementKcal` and `exerciseKcal` are `null`. It is an estimate: say it.
  - The parts always add up to `kcal`. For that, `movementKcal` takes the difference of rounding (1 kcal at most).
  - It is `null` without a weight up to that day, and when the day was never opened, because its activity level
    isn't known.
  - Resting and movement are always the ones of the complete day. In the current day, say that it isn't finished: in
    the morning the difference is very negative, and it is normal.
- **`differenceKcal`** is eaten − burned: negative when the user ate less than what they burned.
- **`targetKcal`** is the one of the goal the user had that day, and `null` before the first goal. It doesn't
  include exercise.
- **`counts`**: the day enters the averages of its week. **`notes`** says why not, in this order, and there can be
  several:

| `notes` | What to say |
|---|---|
| `FUTURE` | The day hasn't started (only in the current week) |
| `IN_PROGRESS` | It is today. It never counts until it ends |
| `NEVER_OPENED` | The day was never opened |
| `NOTHING_CONFIRMED` | No food is confirmed |
| `FOODS_PENDING` | `pendingFoods` foods without an answer |
| `EXERCISES_PENDING` | `pendingExercises` exercises without an answer. With the calories of the watch they don't stop the day, so it isn't here |
| `NO_WEIGHT` | There is no weight up to that day, so nothing burned. **It is the only one that doesn't stop the day from counting** |

**A week** (`GET /balance/weeks/2026-01-05?today=2026-01-14`). `days` always has the seven, from Monday to Sunday
(here only two):

```json
{ "week": { "monday": "2026-01-05", "sunday": "2026-01-11", "inProgress": false, "countedDays": 4, "burnedDays": 4,
            "eaten": { "kcal": 2055, "proteinGrams": 118.6, "carbsGrams": 218.8, "fatGrams": 71.3 },
            "burnedKcal": 2627, "differenceKcal": -572, "targetKcal": 2050,
            "targetChanged": false, "kilos": 79.80, "weights": 2,
            "result": { "status": "NOT_ENOUGH_DATA", "missing": ["FEW_DAYS", "MORE_WEEKS"], "goalType": "LOSE",
                        "goalGramsPerWeek": 500, "countsFrom": "2026-01-05", "gramsPerWeek": null, "weeks": [] },
            "real": null },
  "days": [
    { "date": "2026-01-06", "counts": true, "notes": [], "pendingFoods": 0, "pendingExercises": 1,
      "eaten": { "kcal": 1985, "proteinGrams": 118.0, "carbsGrams": 205.0, "fatGrams": 69.0 },
      "targetKcal": 2050, "burned": { "kcal": 2424, "restingKcal": 1724, "movementKcal": null, "exerciseKcal": null, "activeKcal": 700 },
      "differenceKcal": -439 },
    { "date": "2026-01-08", "counts": false, "notes": ["NEVER_OPENED"], "pendingFoods": 0, "pendingExercises": 0,
      "eaten": null,
      "targetKcal": 2050, "burned": null,
      "differenceKcal": null } ] }
```

- **All the values of `week` are averages per day** (except `result` and `real`, explained below), and the list has the same object. Show `countedDays` as "4 of
  7", and warn about the others with their `notes`.
- **Which days each average uses:** `eaten`, the `countedDays`. `burnedKcal` and `differenceKcal`, the `burnedDays`:
  the ones of them that also have a weight. They are only different in the weeks around the user's first weight.
  Then say it, because the difference isn't `eaten.kcal` − `burnedKcal`: it compares what was eaten and burned in
  the same days.
- **Without days**, those averages are `null`: show "no data", never 0.
- **`targetKcal`** is the average of the targets of the days that count, so it can be compared with `eaten`. When
  none counts, it is the one of the seven days. `targetChanged` is `true` when the target wasn't the same all the
  week (also when the first goal started in the middle): say it, and draw the target of each day in the chart.
- **`kilos`** is the average of the weights recorded that week (`weights` of them), `null` without any. It doesn't
  use older ones, and it doesn't depend on the days that count.
- **`inProgress`** is the current week. Its averages only have the days that already ended, so on Monday there are
  none.
- **The list** goes from the week of the first day with an answer to the current one, and has the empty weeks in the
  middle. Without any answer, it only has the current one. It is paged like the others, but it is always newest
  first: `sort` is ignored.
- A week before the first record isn't an error: its days were never opened.

**The last complete week** (`GET /balance/latest?today=2026-01-14`), for the card of *Today*. `week` is the same object as
in the list:

```json
{ "week": { "monday": "2026-01-05", "sunday": "2026-01-11", "inProgress": false, "countedDays": 6, "burnedDays": 6,
            "eaten": { "kcal": 1900, "proteinGrams": 110.0, "carbsGrams": 220.0, "fatGrams": 70.0 },
            "burnedKcal": 2570, "differenceKcal": -670, "targetKcal": 2050,
            "targetChanged": false, "kilos": 79.45, "weights": 2,
            "result": { "status": "SLOWER", "missing": [], "goalType": "LOSE", "goalGramsPerWeek": 500,
                        "countsFrom": "2025-12-01", "gramsPerWeek": -250,
                        "weeks": ["2025-12-15", "2025-12-29", "2026-01-05"] },
            "real": { "gramsPerWeek": -250, "eatenKcal": 2000, "burnedKcal": 2275,
                      "weeks": ["2025-12-15", "2025-12-29", "2026-01-05"] } },
  "goal": { "type": "LOSE", "gramsPerWeek": 500, "targetKcal": 2050, "countsFrom": "2025-12-01" },
  "target": { "suggested": true, "targetKcal": 1730, "differenceKcal": -320, "minTargetKcal": 1580, "limited": false,
              "expectedGramsPerWeek": -500 },
  "noTarget": null }
```

**`result`** compares the change in the average weight with the goal the week had. It is calculated every time, so
correcting the past changes it.

| `status` | Meaning |
|---|---|
| `ON_TRACK` | The real speed is the goal's, more or less half of it, and never more than 150 g. To maintain, up to 150 g up or down. The limits are included |
| `SLOWER` | Less than that. Also when the weight goes in the opposite direction of the goal: the sign of `gramsPerWeek` tells it, so say it |
| `FASTER` | More than that |
| `LOSING`, `GAINING` | Only with a goal to maintain |
| `NOT_ENOUGH_DATA` | `missing` says why, and `gramsPerWeek` is `null` |

- **`gramsPerWeek`** is the real change: negative = lose, positive = gain. `goalGramsPerWeek` has no sign, as in the
  goals, and is `null` to maintain.
- **`weeks`**: the Mondays of the weeks it uses, two to four, oldest first. They are never more than the last four of the
  calendar. A week in the middle without enough data is left out, but its time still counts.
- **`missing`**, in this order, and there can be several:

| `missing` | What to say |
|---|---|
| `IN_PROGRESS` | The current week has no result until it ends |
| `NO_GOAL` | The week had no goal |
| `NEW_GOAL` | The goal started in the middle of this week, or its type or speed changed. It counts from `countsFrom`, a Monday, and the first result needs two complete weeks from it |
| `NO_WEIGHTS` | No weight was recorded this week |
| `FEW_DAYS` | `countedDays` of the 5 days it needs |
| `MORE_WEEKS` | In the weeks of the goal before this one (up to three), none has a weight and 5 days that count |

- **A change of only the calories** doesn't restart the result. Another type or speed does: on a Monday from that week, and
  on another day from the next one. The weeks before keep the result with the goal they had.
- Right after a change, the last complete week still shows its old goal. When `goal.countsFrom` is after
  `week.monday`, say that the new one counts from that day.

**`real`** is what the user really burned a day, from what they ate and the change in weight (1.1 kcal a day for each gram a
week). It doesn't use the goal, so it can exist when `result` has no data yet, and its `weeks` can be others. It is `null`
without enough data. `eatenKcal` is the average of the averages of those weeks, so it isn't the `eaten.kcal` of the week.
It isn't `burnedKcal` of the week either: that one is the estimate. Food that wasn't recorded makes it lower.

**`target`** is the target for the current goal with the real burned. When it is `null`, `noTarget` says why:

| `noTarget` | What to say |
|---|---|
| `NO_GOAL` | Choose a goal first |
| `GOAL_STARTS_LATER` | The current goal starts after `today` (for example after a trip) |
| `NOT_ENOUGH_DATA` | `week.real` is `null`. `week.result.missing` says why, except with `NO_GOAL` or `NEW_GOAL`: then look at `week.weights` and `week.countedDays` |
| `TOO_FAST` | The weight changes more than 900 g per week, up or down. "The change is too fast to calculate a target. At the start of a diet, much of it is water. Wait for more weeks". `result` and `real` are the usual ones, but don't present `real.burnedKcal` as what the user burns |

- **Offer it only when `suggested` is `true`:** it is 100 kcal or more from the current one (`differenceKcal`, negative =
  eat less). It can also be `true` when the result is `ON_TRACK`, because the user doesn't eat what the target says.
- **The reason:** `real.eatenKcal`, `real.gramsPerWeek` and `real.burnedKcal`. "You ate 2,000 kcal and lost 250 g per
  week, so you burn about 2,275".
- **It already includes the user's usual exercise,** because it comes from the real change in weight. The suggestion of
  `GET /goals/suggestion` doesn't: say it, or the two numbers look like a contradiction.
- **Accepting it:** open the goal form with `goal.type`, `goal.gramsPerWeek` and `target.targetKcal`, and save it with
  `POST /goals`, which always accepts it: it is never below `minTargetKcal`. Only if the weight or the profile changed in the
  meantime it can give `goal.targetTooLow`: load it again. Don't replace the target with the one of `GET /goals/suggestion`.
- **`limited`**: a limit changed the number. Explain it with `expectedGramsPerWeek`, as in the goals. If the goal is to lose
  and it is 0 or more, say that no weight loss is expected with it. When that speed is far from the goal's, suggest also
  checking the activity level in the profile: if it is too high, the lowest target is too.
- **When `suggested` is `false`,** don't offer a change:
  - `limited` is `false`: "Your target fits what you really burn".
  - `limited` is `true`: "Your target is already close to the limit. With it, expect about 240 g per week instead of 500".
    The user can choose a slower speed.
