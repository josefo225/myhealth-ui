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
| `food.unitInUse` | 422 | `unit` | Some recipe (maybe a hidden one) or the weekly plan has the food, so it stays in `unit` |
| `food.unknown` | 422 | `foodId` | The food of an ingredient or of the plan doesn't exist or belongs to another user |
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
| `plan.portionUnknown` | 422 | `foodId`, `foodName`, `portion` | The food doesn't have that portion now (it was renamed or removed): let the user choose another one |
| `meal.unknown` | 422 | `mealId` | The meal doesn't exist or belongs to another user |
| `recipe.unknown` | 422 | `recipeId` | A recipe of the plan doesn't exist or belongs to another user |
| `exercise.levelUnknown` | 422 | `exercise` | That exercise doesn't have that level |
| `exercise.futureDate` | 422 | `date` | The date is in the future |
| `exercise.dateTooOld` | 422 | `date`, `min` | The date is before 1900-01-01: probably a typing mistake |
| `exercise.profileMissing` | 422 | — | Create the profile first |
| `exercise.weightMissing` | 422 | `date` | There is no weight up to that date: record one first |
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
- `unit`: `G` or `ML`. It can't change while some recipe or the weekly plan has the food. `amount`: from 1 to 1,000. All the numbers have up to 2 decimals.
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

What the user expects to eat, the same every week. Each user has one, so its address has no id. It needs the profile.

| Endpoint | What it does |
|---|---|
| `GET /plan` | The complete week, with the values of each item, meal and day |
| `PUT /plan/{day}` | Saves one complete day (`MONDAY` to `SUNDAY`) and returns it, as in `days` |

```json
{ "days": [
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
    "total": { "kcal": 317.5, "proteinGrams": 7.5, "carbsGrams": 51.3, "fatGrams": 8.3 } } ] }
```

To save that day:

```json
{ "version": 0,
  "meals": [ { "mealId": 1, "items": [ { "foodId": 1, "portion": { "name": "1 slice", "quantity": 2 } },
                                       { "recipeId": 1, "servings": 0.5 } ] } ] }
```

- `days` always has the seven days, from Monday to Sunday, and each day all the meals, in order, also the empty ones.
- `version` is `null` when the day was never saved: send it back like any other one. A 409 has the day in `args.id`.
- **A `PUT` replaces the complete day:** a meal that isn't sent stays empty. `{ "meals": [], "version": 0 }` empties the day.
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
- Correcting a food or a recipe changes the plan at once. Only the answer is rounded, so the items can add up to a bit
  more or less than `total`.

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
