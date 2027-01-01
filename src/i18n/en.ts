/** English texts shown to the user: key → message, with `{arg}` placeholders filled by `t`. */
export const en = {
  'app.name': 'myhealth',
  'app.loading': 'Loading…',

  'nav.label': 'Main',
  'nav.skip': 'Skip to content',
  'nav.today': 'Today',
  'nav.body': 'Body',
  'nav.more': 'More',

  'home.profile.ready': 'Your profile is ready',

  'form.save': 'Save',
  'form.saving': 'Saving…',
  // After an error 409, once the page has loaded the latest data.
  'form.conflict': 'What you typed is still here, and the other fields show the latest data.',
  // The same error, when the latest data is what the user typed: an earlier try did save it.
  'form.alreadySaved': 'What you typed is already saved.',
  'unsaved.title': 'Leave without saving?',
  'unsaved.text': 'Your changes on this page will be lost.',
  'unsaved.stay': 'Keep editing',
  'unsaved.leave': 'Leave without saving',

  'pagination.label': 'Pages of the list',
  'pagination.status': 'Page {page} of {pages}',
  'pagination.previous': 'Previous',
  'pagination.next': 'Next',

  'weight.title': 'Weight',
  'weight.new': 'New weight',
  'weight.edit': 'Edit the weight',
  'weight.back': 'Back to the weights',
  'weight.date': 'Date',
  'weight.kilos': 'Weight (kg)',
  'weight.kilos.short': 'kg',
  'weight.kilos.hint': 'Up to two decimals, such as 80.5.',
  'weight.bmi': 'BMI',
  'weight.empty': 'You don’t have any weights yet. Add the first one.',
  'weight.done.profile': 'Your profile was created. Now add your first weight. You can also do it later.',
  'weight.done.saved': 'The weight was saved.',
  'weight.done.deleted': 'The weight was deleted.',
  'weight.list.title': 'All the weights',
  'weight.list.hint': 'Choose a date to edit or delete its weight.',
  'weight.chart.title': 'Chart',
  'weight.chart.range': 'Time shown in the chart',
  'weight.chart.months': '3 months',
  'weight.chart.year': '1 year',
  'weight.chart.empty': 'There are no weights in this time.',
  'weight.chart.one': 'One weight: {kilos}\u00a0kg on {date}.',
  'weight.chart.many':
    '{count} weights, from {first}\u00a0kg on {firstDate} to {last}\u00a0kg on {lastDate}.',
  'weight.editTaken': 'Edit the weight of that day',
  'weight.composition': 'This weight has values from a machine. They stay as they are when you save.',
  'weight.compositionRefused':
    'The server did not accept the machine’s values of this weight, and they cannot be changed here yet. Nothing was saved.',
  'weight.delete': 'Delete the weight',
  'weight.deleting': 'Deleting…',
  'weight.delete.title': 'Delete the weight of {date}?',
  'weight.delete.text': 'It cannot be recovered.',
  'weight.delete.composition': 'The values from the machine are deleted too. They cannot be recovered.',
  'weight.delete.cancel': 'Keep it',
  'weight.notFound': 'Weight not found',

  'goal.title': 'Goal',
  'goal.disclaimer': 'The numbers on this page are estimates, not medical advice.',
  'goal.afterWeight': 'The weight was saved. Now choose your goal. You can also do it later.',
  'goal.saved': 'Your goal was saved. It starts today.',
  'goal.current': 'Current goal',
  'goal.new': 'New goal',
  'goal.change': 'Change the goal',
  'goal.change.text': 'The new goal starts today. The current one stays in your past goals.',
  'goal.replacesToday': 'Your current goal started today. If you save another one today, it replaces it.',
  'goal.past': 'Past goals',
  'goal.since': 'Start date',
  'goal.type': 'Goal',
  'goal.type.LOSE': 'Lose weight',
  'goal.type.MAINTAIN': 'Maintain weight',
  'goal.type.GAIN': 'Gain weight',
  'goal.speed': 'Speed (grams per week)',
  'goal.speed.hint': 'From 50 to 900.',
  'goal.speed.title': 'A whole number from 50 to 900.',
  'goal.speed.value': '{grams}\u00a0g per week',
  'goal.wholeNumber': 'A whole number, without a point or a comma.',
  'goal.target': 'Calories per day',
  'goal.target.hint': 'Without exercise. If you change the goal or the speed, choose them again.',
  'goal.target.value': '{kcal}\u00a0kcal',
  'goal.kcal': 'kcal',
  'goal.belowLimit':
    'Your target is below the lowest calories allowed for you ({min}\u00a0kcal). Please choose a new goal.',
  'goal.suggest': 'Suggest the calories',
  'goal.suggesting': 'Calculating…',
  'goal.suggestion.target': 'Suggestion: {kcal}\u00a0kcal per day',
  'goal.suggestion.why':
    'You burn about {burned}\u00a0kcal per day, without exercise. Calculated with your weight of {kilos}\u00a0kg on {date}.',
  'goal.suggestion.min': 'The lowest calories you can choose are {min}\u00a0kcal.',
  'goal.suggestion.use': 'Use {kcal}\u00a0kcal',
  'goal.limited.low': 'These are the lowest calories allowed for you.',
  'goal.limited.high': 'These are the highest calories allowed.',
  'goal.limited.asked': 'So the speed is not the {grams}\u00a0g per week that you asked for.',
  'goal.expected.lose': 'With these calories, you can expect to lose about {grams}\u00a0g per week.',
  'goal.expected.gain': 'With these calories, you can expect to gain about {grams}\u00a0g per week.',
  'goal.expected.same': 'With these calories, you can expect to keep your weight.',
  'goal.expected.noLoss': 'With these calories, no weight loss is expected.',
  'goal.addProfile': 'Create the profile',
  'goal.addWeight': 'Add a weight',

  'profile.title': 'Profile',
  'profile.create.title': 'Create your profile',
  'profile.create.text': 'The app needs these data for its calculations. You can change them later.',
  'profile.saved': 'Your profile was saved.',
  'profile.height': 'Height (cm)',
  'profile.height.hint': 'Up to one decimal, such as 170.5.',
  'profile.birthDate': 'Birth date',
  'profile.sex': 'Sex',
  'profile.sex.hint': 'Only for the calorie formula and the health limits.',
  'profile.sex.FEMALE': 'Female',
  'profile.sex.MALE': 'Male',
  'profile.activity': 'Daily activity, without exercise',
  'profile.activity.hint':
    'Choose the one most like your normal day. Don’t count your exercise: it is recorded apart, and it would count twice.',
  'profile.activity.MOSTLY_SITTING': 'Mostly sitting',
  'profile.activity.MOSTLY_SITTING.example': 'Desk work, little walking',
  'profile.activity.LIGHT_MOVEMENT': 'Light movement',
  'profile.activity.LIGHT_MOVEMENT.example': 'Desk work, housework and some walking',
  'profile.activity.ON_YOUR_FEET': 'On your feet',
  'profile.activity.ON_YOUR_FEET.example': 'Waiter, shop assistant',
  'profile.activity.PHYSICAL_WORK': 'Physical work',
  'profile.activity.PHYSICAL_WORK.example': 'Farm work, construction',

  'more.profile.text': 'Your height, birth date, sex and daily activity.',
  'more.profile.open': 'Open the profile',
  'more.goal.text': 'Lose, maintain or gain weight, and your calories per day.',
  'more.goal.open': 'Open the goal',
  'more.theme': 'Theme',
  'more.account': 'Account',
  'more.name': 'Name',
  'more.email': 'Email',
  'theme.light': 'Light theme',
  'theme.dark': 'Dark theme',

  'auth.login': 'Log in',
  'auth.logout': 'Log out',
  'auth.logout.failed': 'You are still logged in: the logout could not be completed. Try again.',
  'auth.loggedOut.title': 'You have been logged out',
  'auth.loggedOut.text': 'Your session ended. Log in again to continue where you were.',
  'auth.noAccess.title': 'No access to myhealth',
  'auth.noAccess.text':
    'The account {email} does not have access to myhealth yet. Ask the administrator to grant it, or log out and use another account.',
  'auth.loginFailed.title': 'Login failed',
  'auth.loginFailed.text': 'The login could not be completed. Try again in a moment.',

  'error.title': 'Something went wrong',
  'error.page': 'The page could not be shown. Try again.',
  'error.tryAgain': 'Try again',
  'error.id': 'Error id: {id}',
  'error.notFound.title': 'Page not found',
  'error.notFound.text': 'There is no page at this address.',
  'error.home': 'Go to the home page',

  // The API's error codes (docs/myhealth-api.md, Errors), by `code`.
  'api.request.validation': 'Some fields are not valid. Check the messages next to them.',
  'api.request.invalidSort': 'The list cannot be sorted by “{property}”. Choose another order.',
  'api.request.invalid':
    'The server did not understand the request. Try again, and if it happens again, report the error id.',
  // Shown when even a renewed token is refused: a new login wouldn't help.
  'api.auth.unauthenticated':
    'The server did not accept your login. Try again, and if it happens again, report the error id.',
  'api.auth.forbidden': 'Your account does not have access to myhealth. Ask the administrator to grant it.',
  'api.profile.notFound': 'You don’t have a profile yet. Create it first.',
  'api.profile.exists': 'You already have a profile. Edit it instead of creating another one.',
  'api.profile.age': 'The age must be from {min} to {max} years. Check the birth date.',
  'api.weight.notFound': 'This weight does not exist. It may have been deleted.',
  'api.weight.dateTaken': 'You already have a weight on {date}. Edit that one, or choose another day.',
  'api.weight.futureDate': 'The date {date} is in the future. Choose today or a past day.',
  'api.weight.dateTooOld': 'The date is too old. Check the year.',
  'api.weight.fatMissing': 'Type the fat, in kilos or as a percentage.',
  'api.weight.partTooHeavy':
    'One of the machine’s values is more than your whole weight ({max}\u00a0kg). Check the weight, or the machine’s values.',
  'api.skinfold.notFound': 'This skinfold record does not exist. It may have been deleted.',
  'api.skinfold.dateTaken': 'You already have skinfolds on {date}. Edit that record, or choose another day.',
  'api.skinfold.futureDate': 'The date {date} is in the future. Choose today or a past day.',
  'api.skinfold.dateTooOld': 'The date is too old. Check the year.',
  'api.skinfold.profileMissing': 'Create your profile first. It is needed to calculate the results.',
  'api.skinfold.foldsMissing': 'Some skinfolds are missing. Type all the ones that one method needs.',
  'api.tapeMeasure.notFound': 'This tape measure record does not exist. It may have been deleted.',
  'api.tapeMeasure.dateTaken':
    'You already have tape measures on {date}. Edit that record, or choose another day.',
  'api.tapeMeasure.futureDate': 'The date {date} is in the future. Choose today or a past day.',
  'api.tapeMeasure.dateTooOld': 'The date is too old. Check the year.',
  'api.tapeMeasure.empty': 'Type at least one measure.',
  'api.food.notFound': 'This food does not exist. Go back to your list and choose another one.',
  'api.food.nameTaken':
    'You already have a food called “{name}”. Choose another name. If you don’t see that food in your list, it is hidden.',
  'api.food.usdaTaken':
    'You already saved this food as “{name}”. If you don’t see it in your list, it is hidden: show it again.',
  'api.food.usdaValues': 'This food comes from the USDA. You can only change its name and its portions.',
  'api.food.kcalTooHigh':
    'That is more than {max} kcal per 100 g or ml. Check the numbers, and that they are kcal and not kJ.',
  'api.food.nutrientsTooHigh':
    'The protein, carbohydrates and fat add up to more than {max} g per 100 g or ml. Check the numbers.',
  'api.food.portionRepeated': 'Two portions are called “{name}”. Change the name of one of them.',
  'api.food.unitInUse':
    'This food is in your weekly plan or in a recipe, maybe a hidden one, so its unit cannot change. Create another food with the other unit.',
  'api.food.unknown': 'One of the foods does not exist. Remove it and choose another one.',
  'api.recipe.notFound': 'This recipe does not exist. Go back to your list and choose another one.',
  'api.recipe.nameTaken':
    'You already have a recipe called “{name}”. Choose another name. If you don’t see that recipe in your list, it is hidden.',
  'api.recipe.amountOrPortion': 'One ingredient needs an amount or a portion, and not both. Check them.',
  'api.recipe.foodHidden':
    '“{foodName}” is hidden, so it cannot be added. Show it again first, or choose another food.',
  'api.recipe.portionUnknown':
    '“{foodName}” does not have the portion “{portion}” any more. Choose another portion, or type the amount.',
  'api.recipe.unknown': 'One of the recipes does not exist. Remove it and choose another one.',
  'api.day.notFound': 'This day is not open yet. Open it first.',
  'api.dayItem.notFound':
    'This is not in the day any more. The plan may have been copied again. Load the page again.',
  'api.dayExercise.notFound':
    'This exercise is not in the day any more. The plan may have been copied again. Load the page again.',
  'api.day.futureDate': 'The date {date} is in the future. Choose today or a past day.',
  'api.day.dateTooOld': 'The date is too old. Check the year.',
  'api.day.profileMissing': 'Create your profile first. The daily record needs it.',
  'api.day.alreadyRecorded':
    'The plan cannot be copied again, because you already confirmed, skipped or added something in this day.',
  'api.day.itemNotPlanned': 'You added this yourself, so it cannot be skipped. Delete it instead.',
  'api.day.itemPlanned': 'This comes from your plan, so it cannot be deleted. Skip it instead.',
  'api.day.tooManyItems': 'You can add at most {max} foods and recipes to a meal.',
  'api.day.tooManyExercises': 'You can add at most {max} exercises to a day.',
  'api.day.weightMissing':
    'There is no weight on {date} or before, so the calories cannot be estimated. Type them, or record a weight first.',
  'api.day.exerciseAnswer':
    'The minutes or the calories are not right for this answer. Load the page again and repeat the change.',
  'api.day.foodOrRecipe':
    'The amount is not right for this food or recipe. Load the page again and repeat the change.',
  'api.day.amountOrPortion': 'Type an amount or choose a portion, not both.',
  'api.day.foodHidden':
    '“{foodName}” is hidden, so it cannot be added. Show it again first, or choose another food.',
  'api.day.recipeHidden':
    '“{recipeName}” is hidden, so it cannot be added. Show it again first, or choose another recipe.',
  'api.day.portionUnknown':
    '“{foodName}” does not have the portion “{portion}” any more. Choose another one.',
  'api.meal.unknown': 'One of the meals does not exist. Load the page again to see your meals.',
  'api.plan.profileMissing': 'Create your profile first. The weekly plan needs it.',
  'api.plan.mealRepeated': 'The same meal is twice in the day. Load the page again and repeat the change.',
  'api.plan.foodOrRecipe':
    'One item is not complete. Choose a food with its amount or portion, or a recipe with its servings.',
  'api.plan.amountOrPortion':
    'One food needs an amount or a portion, and not both. Check the foods of the day.',
  'api.plan.foodHidden':
    '“{foodName}” is hidden, so it cannot be added. Show it again first, or choose another food.',
  'api.plan.recipeHidden':
    '“{recipeName}” is hidden, so it cannot be added. Show it again first, or choose another recipe.',
  'api.plan.sameDay': 'A day cannot be copied to itself. Choose other days.',
  'api.plan.portionUnknown':
    '“{foodName}” does not have the portion “{portion}” any more. Choose another portion, or type the amount.',
  'api.usda.notFound':
    'The USDA does not have this food, or some of its values are missing. Choose another one.',
  'api.usda.unavailable':
    'The USDA does not answer now. Try again later. You can still use the foods in your list.',
  'api.usda.limit':
    'There were too many USDA searches in the last hour. Try again later. You can still use the foods in your list.',
  'api.exercise.levelUnknown': 'This exercise does not have that level. Choose another one.',
  'api.exercise.futureDate': 'The date {date} is in the future. Choose today or a past day.',
  'api.exercise.dateTooOld': 'The date is too old. Check the year.',
  'api.exercise.profileMissing': 'Create your profile first. It is needed to calculate the calories.',
  'api.exercise.weightMissing':
    'There is no weight on {date} or before. Record one first: it is needed to calculate the calories.',
  'api.goal.notFound': 'You don’t have a goal yet. Create it first.',
  'api.goal.profileMissing': 'Create your profile first. It is needed to calculate the target.',
  'api.goal.weightMissing': 'Record your weight first. It is needed to calculate the target.',
  'api.goal.speedNotAllowed': 'A goal to maintain the weight has no speed. Remove the speed.',
  'api.goal.targetTooLow': 'The target is too low for you. Type {min}\u00a0kcal or more.',
  'api.goal.startDateNotToday': 'A goal must start today, not on {startDate}. Check the date of your device.',
  'api.goal.beforeCurrent':
    'Your current goal starts on {currentStartDate}. Wait until that day to change it.',
  'api.balance.notToday': 'The date of your device is not right. Check it and load the page again.',
  'api.balance.futureDate': 'The date {date} is in the future. Choose today or a past day.',
  'api.balance.dateTooOld': 'The date is too old. Check the year.',
  'api.balance.notMonday': 'The week must start on a Monday. Choose {monday}.',
  'api.balance.profileMissing': 'Create your profile first. The balance needs it.',
  'api.conflict.version': 'This was changed somewhere else. Check the latest data and try again.',
  'api.conflict.data':
    'This was already saved, or it conflicts with other data. Check the latest data before trying again.',
  'api.server.error':
    'The server had an unexpected error. Try again, and if it happens again, report the error id.',
  // Not from the backend: the request did not reach it.
  'api.network.unavailable': 'The server could not be reached. Check your connection and try again.',

  // The rules of the field errors in `request.validation`.
  'field.NotNull': 'Required.',
  'field.NotBlank': 'Required.',
  // For the length of a text and for the number of elements of a list.
  'field.Size': 'Too short or too long: from {min} to {max} allowed.',
  'field.DecimalMin': 'Must be {value} or more.',
  'field.DecimalMax': 'Must be {value} or less.',
  'field.Min': 'Must be {value} or more.',
  'field.Max': 'Must be {value} or less.',
  'field.Digits': 'At most {integer} digits before the decimal point and {fraction} after it.',
}
