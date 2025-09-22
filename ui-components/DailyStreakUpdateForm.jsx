/* eslint-disable */
"use client";
import * as React from "react";
import { Button, Flex, Grid, TextField } from "@aws-amplify/ui-react";
import { fetchByPath, getOverrideProps, validateField } from "./utils";
import { generateClient } from "aws-amplify/api";
import { getDailyStreak } from "./graphql/queries";
import { updateDailyStreak } from "./graphql/mutations";
const client = generateClient();
export default function DailyStreakUpdateForm(props) {
  const {
    id: idProp,
    dailyStreak: dailyStreakModelProp,
    onSuccess,
    onError,
    onSubmit,
    onValidate,
    onChange,
    overrides,
    ...rest
  } = props;
  const initialValues = {
    owner: "",
    userId: "",
    currentStreak: "",
    longestStreak: "",
    lastActiveDate: "",
    streakStartDate: "",
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [userId, setUserId] = React.useState(initialValues.userId);
  const [currentStreak, setCurrentStreak] = React.useState(
    initialValues.currentStreak
  );
  const [longestStreak, setLongestStreak] = React.useState(
    initialValues.longestStreak
  );
  const [lastActiveDate, setLastActiveDate] = React.useState(
    initialValues.lastActiveDate
  );
  const [streakStartDate, setStreakStartDate] = React.useState(
    initialValues.streakStartDate
  );
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = dailyStreakRecord
      ? { ...initialValues, ...dailyStreakRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setUserId(cleanValues.userId);
    setCurrentStreak(cleanValues.currentStreak);
    setLongestStreak(cleanValues.longestStreak);
    setLastActiveDate(cleanValues.lastActiveDate);
    setStreakStartDate(cleanValues.streakStartDate);
    setErrors({});
  };
  const [dailyStreakRecord, setDailyStreakRecord] =
    React.useState(dailyStreakModelProp);
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getDailyStreak.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getDailyStreak
        : dailyStreakModelProp;
      setDailyStreakRecord(record);
    };
    queryData();
  }, [idProp, dailyStreakModelProp]);
  React.useEffect(resetStateValues, [dailyStreakRecord]);
  const validations = {
    owner: [],
    userId: [{ type: "Required" }],
    currentStreak: [],
    longestStreak: [],
    lastActiveDate: [],
    streakStartDate: [],
  };
  const runValidationTasks = async (
    fieldName,
    currentValue,
    getDisplayValue
  ) => {
    const value =
      currentValue && getDisplayValue
        ? getDisplayValue(currentValue)
        : currentValue;
    let validationResponse = validateField(value, validations[fieldName]);
    const customValidator = fetchByPath(onValidate, fieldName);
    if (customValidator) {
      validationResponse = await customValidator(value, validationResponse);
    }
    setErrors((errors) => ({ ...errors, [fieldName]: validationResponse }));
    return validationResponse;
  };
  return (
    <Grid
      as="form"
      rowGap="15px"
      columnGap="15px"
      padding="20px"
      onSubmit={async (event) => {
        event.preventDefault();
        let modelFields = {
          owner: owner ?? null,
          userId,
          currentStreak: currentStreak ?? null,
          longestStreak: longestStreak ?? null,
          lastActiveDate: lastActiveDate ?? null,
          streakStartDate: streakStartDate ?? null,
        };
        const validationResponses = await Promise.all(
          Object.keys(validations).reduce((promises, fieldName) => {
            if (Array.isArray(modelFields[fieldName])) {
              promises.push(
                ...modelFields[fieldName].map((item) =>
                  runValidationTasks(fieldName, item)
                )
              );
              return promises;
            }
            promises.push(
              runValidationTasks(fieldName, modelFields[fieldName])
            );
            return promises;
          }, [])
        );
        if (validationResponses.some((r) => r.hasError)) {
          return;
        }
        if (onSubmit) {
          modelFields = onSubmit(modelFields);
        }
        try {
          Object.entries(modelFields).forEach(([key, value]) => {
            if (typeof value === "string" && value === "") {
              modelFields[key] = null;
            }
          });
          await client.graphql({
            query: updateDailyStreak.replaceAll("__typename", ""),
            variables: {
              input: {
                id: dailyStreakRecord.id,
                ...modelFields,
              },
            },
          });
          if (onSuccess) {
            onSuccess(modelFields);
          }
        } catch (err) {
          if (onError) {
            const messages = err.errors.map((e) => e.message).join("\n");
            onError(modelFields, messages);
          }
        }
      }}
      {...getOverrideProps(overrides, "DailyStreakUpdateForm")}
      {...rest}
    >
      <TextField
        label="Owner"
        isRequired={false}
        isReadOnly={false}
        value={owner}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner: value,
              userId,
              currentStreak,
              longestStreak,
              lastActiveDate,
              streakStartDate,
            };
            const result = onChange(modelFields);
            value = result?.owner ?? value;
          }
          if (errors.owner?.hasError) {
            runValidationTasks("owner", value);
          }
          setOwner(value);
        }}
        onBlur={() => runValidationTasks("owner", owner)}
        errorMessage={errors.owner?.errorMessage}
        hasError={errors.owner?.hasError}
        {...getOverrideProps(overrides, "owner")}
      ></TextField>
      <TextField
        label="User id"
        isRequired={true}
        isReadOnly={false}
        value={userId}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId: value,
              currentStreak,
              longestStreak,
              lastActiveDate,
              streakStartDate,
            };
            const result = onChange(modelFields);
            value = result?.userId ?? value;
          }
          if (errors.userId?.hasError) {
            runValidationTasks("userId", value);
          }
          setUserId(value);
        }}
        onBlur={() => runValidationTasks("userId", userId)}
        errorMessage={errors.userId?.errorMessage}
        hasError={errors.userId?.hasError}
        {...getOverrideProps(overrides, "userId")}
      ></TextField>
      <TextField
        label="Current streak"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={currentStreak}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              currentStreak: value,
              longestStreak,
              lastActiveDate,
              streakStartDate,
            };
            const result = onChange(modelFields);
            value = result?.currentStreak ?? value;
          }
          if (errors.currentStreak?.hasError) {
            runValidationTasks("currentStreak", value);
          }
          setCurrentStreak(value);
        }}
        onBlur={() => runValidationTasks("currentStreak", currentStreak)}
        errorMessage={errors.currentStreak?.errorMessage}
        hasError={errors.currentStreak?.hasError}
        {...getOverrideProps(overrides, "currentStreak")}
      ></TextField>
      <TextField
        label="Longest streak"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={longestStreak}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              currentStreak,
              longestStreak: value,
              lastActiveDate,
              streakStartDate,
            };
            const result = onChange(modelFields);
            value = result?.longestStreak ?? value;
          }
          if (errors.longestStreak?.hasError) {
            runValidationTasks("longestStreak", value);
          }
          setLongestStreak(value);
        }}
        onBlur={() => runValidationTasks("longestStreak", longestStreak)}
        errorMessage={errors.longestStreak?.errorMessage}
        hasError={errors.longestStreak?.hasError}
        {...getOverrideProps(overrides, "longestStreak")}
      ></TextField>
      <TextField
        label="Last active date"
        isRequired={false}
        isReadOnly={false}
        type="date"
        value={lastActiveDate}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              currentStreak,
              longestStreak,
              lastActiveDate: value,
              streakStartDate,
            };
            const result = onChange(modelFields);
            value = result?.lastActiveDate ?? value;
          }
          if (errors.lastActiveDate?.hasError) {
            runValidationTasks("lastActiveDate", value);
          }
          setLastActiveDate(value);
        }}
        onBlur={() => runValidationTasks("lastActiveDate", lastActiveDate)}
        errorMessage={errors.lastActiveDate?.errorMessage}
        hasError={errors.lastActiveDate?.hasError}
        {...getOverrideProps(overrides, "lastActiveDate")}
      ></TextField>
      <TextField
        label="Streak start date"
        isRequired={false}
        isReadOnly={false}
        type="date"
        value={streakStartDate}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              currentStreak,
              longestStreak,
              lastActiveDate,
              streakStartDate: value,
            };
            const result = onChange(modelFields);
            value = result?.streakStartDate ?? value;
          }
          if (errors.streakStartDate?.hasError) {
            runValidationTasks("streakStartDate", value);
          }
          setStreakStartDate(value);
        }}
        onBlur={() => runValidationTasks("streakStartDate", streakStartDate)}
        errorMessage={errors.streakStartDate?.errorMessage}
        hasError={errors.streakStartDate?.hasError}
        {...getOverrideProps(overrides, "streakStartDate")}
      ></TextField>
      <Flex
        justifyContent="space-between"
        {...getOverrideProps(overrides, "CTAFlex")}
      >
        <Button
          children="Reset"
          type="reset"
          onClick={(event) => {
            event.preventDefault();
            resetStateValues();
          }}
          isDisabled={!(idProp || dailyStreakModelProp)}
          {...getOverrideProps(overrides, "ResetButton")}
        ></Button>
        <Flex
          gap="15px"
          {...getOverrideProps(overrides, "RightAlignCTASubFlex")}
        >
          <Button
            children="Submit"
            type="submit"
            variation="primary"
            isDisabled={
              !(idProp || dailyStreakModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
