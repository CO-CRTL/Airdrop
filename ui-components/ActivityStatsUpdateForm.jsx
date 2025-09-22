/* eslint-disable */
"use client";
import * as React from "react";
import { Button, Flex, Grid, TextField } from "@aws-amplify/ui-react";
import { fetchByPath, getOverrideProps, validateField } from "./utils";
import { generateClient } from "aws-amplify/api";
import { getActivityStats } from "./graphql/queries";
import { updateActivityStats } from "./graphql/mutations";
const client = generateClient();
export default function ActivityStatsUpdateForm(props) {
  const {
    id: idProp,
    activityStats: activityStatsModelProp,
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
    date: "",
    dailyClicks: "",
    dailySteps: "",
    dailyCOEarned: "",
    onlineTime: "",
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [userId, setUserId] = React.useState(initialValues.userId);
  const [date, setDate] = React.useState(initialValues.date);
  const [dailyClicks, setDailyClicks] = React.useState(
    initialValues.dailyClicks
  );
  const [dailySteps, setDailySteps] = React.useState(initialValues.dailySteps);
  const [dailyCOEarned, setDailyCOEarned] = React.useState(
    initialValues.dailyCOEarned
  );
  const [onlineTime, setOnlineTime] = React.useState(initialValues.onlineTime);
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = activityStatsRecord
      ? { ...initialValues, ...activityStatsRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setUserId(cleanValues.userId);
    setDate(cleanValues.date);
    setDailyClicks(cleanValues.dailyClicks);
    setDailySteps(cleanValues.dailySteps);
    setDailyCOEarned(cleanValues.dailyCOEarned);
    setOnlineTime(cleanValues.onlineTime);
    setErrors({});
  };
  const [activityStatsRecord, setActivityStatsRecord] = React.useState(
    activityStatsModelProp
  );
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getActivityStats.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getActivityStats
        : activityStatsModelProp;
      setActivityStatsRecord(record);
    };
    queryData();
  }, [idProp, activityStatsModelProp]);
  React.useEffect(resetStateValues, [activityStatsRecord]);
  const validations = {
    owner: [],
    userId: [{ type: "Required" }],
    date: [{ type: "Required" }],
    dailyClicks: [],
    dailySteps: [],
    dailyCOEarned: [],
    onlineTime: [],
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
          date,
          dailyClicks: dailyClicks ?? null,
          dailySteps: dailySteps ?? null,
          dailyCOEarned: dailyCOEarned ?? null,
          onlineTime: onlineTime ?? null,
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
            query: updateActivityStats.replaceAll("__typename", ""),
            variables: {
              input: {
                id: activityStatsRecord.id,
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
      {...getOverrideProps(overrides, "ActivityStatsUpdateForm")}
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
              date,
              dailyClicks,
              dailySteps,
              dailyCOEarned,
              onlineTime,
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
              date,
              dailyClicks,
              dailySteps,
              dailyCOEarned,
              onlineTime,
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
        label="Date"
        isRequired={true}
        isReadOnly={false}
        type="date"
        value={date}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date: value,
              dailyClicks,
              dailySteps,
              dailyCOEarned,
              onlineTime,
            };
            const result = onChange(modelFields);
            value = result?.date ?? value;
          }
          if (errors.date?.hasError) {
            runValidationTasks("date", value);
          }
          setDate(value);
        }}
        onBlur={() => runValidationTasks("date", date)}
        errorMessage={errors.date?.errorMessage}
        hasError={errors.date?.hasError}
        {...getOverrideProps(overrides, "date")}
      ></TextField>
      <TextField
        label="Daily clicks"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={dailyClicks}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              dailyClicks: value,
              dailySteps,
              dailyCOEarned,
              onlineTime,
            };
            const result = onChange(modelFields);
            value = result?.dailyClicks ?? value;
          }
          if (errors.dailyClicks?.hasError) {
            runValidationTasks("dailyClicks", value);
          }
          setDailyClicks(value);
        }}
        onBlur={() => runValidationTasks("dailyClicks", dailyClicks)}
        errorMessage={errors.dailyClicks?.errorMessage}
        hasError={errors.dailyClicks?.hasError}
        {...getOverrideProps(overrides, "dailyClicks")}
      ></TextField>
      <TextField
        label="Daily steps"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={dailySteps}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              dailyClicks,
              dailySteps: value,
              dailyCOEarned,
              onlineTime,
            };
            const result = onChange(modelFields);
            value = result?.dailySteps ?? value;
          }
          if (errors.dailySteps?.hasError) {
            runValidationTasks("dailySteps", value);
          }
          setDailySteps(value);
        }}
        onBlur={() => runValidationTasks("dailySteps", dailySteps)}
        errorMessage={errors.dailySteps?.errorMessage}
        hasError={errors.dailySteps?.hasError}
        {...getOverrideProps(overrides, "dailySteps")}
      ></TextField>
      <TextField
        label="Daily co earned"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={dailyCOEarned}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              dailyClicks,
              dailySteps,
              dailyCOEarned: value,
              onlineTime,
            };
            const result = onChange(modelFields);
            value = result?.dailyCOEarned ?? value;
          }
          if (errors.dailyCOEarned?.hasError) {
            runValidationTasks("dailyCOEarned", value);
          }
          setDailyCOEarned(value);
        }}
        onBlur={() => runValidationTasks("dailyCOEarned", dailyCOEarned)}
        errorMessage={errors.dailyCOEarned?.errorMessage}
        hasError={errors.dailyCOEarned?.hasError}
        {...getOverrideProps(overrides, "dailyCOEarned")}
      ></TextField>
      <TextField
        label="Online time"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={onlineTime}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              dailyClicks,
              dailySteps,
              dailyCOEarned,
              onlineTime: value,
            };
            const result = onChange(modelFields);
            value = result?.onlineTime ?? value;
          }
          if (errors.onlineTime?.hasError) {
            runValidationTasks("onlineTime", value);
          }
          setOnlineTime(value);
        }}
        onBlur={() => runValidationTasks("onlineTime", onlineTime)}
        errorMessage={errors.onlineTime?.errorMessage}
        hasError={errors.onlineTime?.hasError}
        {...getOverrideProps(overrides, "onlineTime")}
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
          isDisabled={!(idProp || activityStatsModelProp)}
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
              !(idProp || activityStatsModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
