/* eslint-disable */
"use client";
import * as React from "react";
import {
  Button,
  Flex,
  Grid,
  SwitchField,
  TextField,
} from "@aws-amplify/ui-react";
import { fetchByPath, getOverrideProps, validateField } from "./utils";
import { generateClient } from "aws-amplify/api";
import { getMiningSession } from "./graphql/queries";
import { updateMiningSession } from "./graphql/mutations";
const client = generateClient();
export default function MiningSessionUpdateForm(props) {
  const {
    id: idProp,
    miningSession: miningSessionModelProp,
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
    startTime: "",
    endTime: "",
    clicks: "",
    steps: "",
    coEarned: "",
    isActive: false,
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [userId, setUserId] = React.useState(initialValues.userId);
  const [startTime, setStartTime] = React.useState(initialValues.startTime);
  const [endTime, setEndTime] = React.useState(initialValues.endTime);
  const [clicks, setClicks] = React.useState(initialValues.clicks);
  const [steps, setSteps] = React.useState(initialValues.steps);
  const [coEarned, setCoEarned] = React.useState(initialValues.coEarned);
  const [isActive, setIsActive] = React.useState(initialValues.isActive);
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = miningSessionRecord
      ? { ...initialValues, ...miningSessionRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setUserId(cleanValues.userId);
    setStartTime(cleanValues.startTime);
    setEndTime(cleanValues.endTime);
    setClicks(cleanValues.clicks);
    setSteps(cleanValues.steps);
    setCoEarned(cleanValues.coEarned);
    setIsActive(cleanValues.isActive);
    setErrors({});
  };
  const [miningSessionRecord, setMiningSessionRecord] = React.useState(
    miningSessionModelProp
  );
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getMiningSession.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getMiningSession
        : miningSessionModelProp;
      setMiningSessionRecord(record);
    };
    queryData();
  }, [idProp, miningSessionModelProp]);
  React.useEffect(resetStateValues, [miningSessionRecord]);
  const validations = {
    owner: [],
    userId: [{ type: "Required" }],
    startTime: [{ type: "Required" }],
    endTime: [],
    clicks: [],
    steps: [],
    coEarned: [],
    isActive: [],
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
  const convertToLocal = (date) => {
    const df = new Intl.DateTimeFormat("default", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      calendar: "iso8601",
      numberingSystem: "latn",
      hourCycle: "h23",
    });
    const parts = df.formatToParts(date).reduce((acc, part) => {
      acc[part.type] = part.value;
      return acc;
    }, {});
    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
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
          startTime,
          endTime: endTime ?? null,
          clicks: clicks ?? null,
          steps: steps ?? null,
          coEarned: coEarned ?? null,
          isActive: isActive ?? null,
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
            query: updateMiningSession.replaceAll("__typename", ""),
            variables: {
              input: {
                id: miningSessionRecord.id,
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
      {...getOverrideProps(overrides, "MiningSessionUpdateForm")}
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
              startTime,
              endTime,
              clicks,
              steps,
              coEarned,
              isActive,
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
              startTime,
              endTime,
              clicks,
              steps,
              coEarned,
              isActive,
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
        label="Start time"
        isRequired={true}
        isReadOnly={false}
        type="datetime-local"
        value={startTime && convertToLocal(new Date(startTime))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              startTime: value,
              endTime,
              clicks,
              steps,
              coEarned,
              isActive,
            };
            const result = onChange(modelFields);
            value = result?.startTime ?? value;
          }
          if (errors.startTime?.hasError) {
            runValidationTasks("startTime", value);
          }
          setStartTime(value);
        }}
        onBlur={() => runValidationTasks("startTime", startTime)}
        errorMessage={errors.startTime?.errorMessage}
        hasError={errors.startTime?.hasError}
        {...getOverrideProps(overrides, "startTime")}
      ></TextField>
      <TextField
        label="End time"
        isRequired={false}
        isReadOnly={false}
        type="datetime-local"
        value={endTime && convertToLocal(new Date(endTime))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              startTime,
              endTime: value,
              clicks,
              steps,
              coEarned,
              isActive,
            };
            const result = onChange(modelFields);
            value = result?.endTime ?? value;
          }
          if (errors.endTime?.hasError) {
            runValidationTasks("endTime", value);
          }
          setEndTime(value);
        }}
        onBlur={() => runValidationTasks("endTime", endTime)}
        errorMessage={errors.endTime?.errorMessage}
        hasError={errors.endTime?.hasError}
        {...getOverrideProps(overrides, "endTime")}
      ></TextField>
      <TextField
        label="Clicks"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={clicks}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              startTime,
              endTime,
              clicks: value,
              steps,
              coEarned,
              isActive,
            };
            const result = onChange(modelFields);
            value = result?.clicks ?? value;
          }
          if (errors.clicks?.hasError) {
            runValidationTasks("clicks", value);
          }
          setClicks(value);
        }}
        onBlur={() => runValidationTasks("clicks", clicks)}
        errorMessage={errors.clicks?.errorMessage}
        hasError={errors.clicks?.hasError}
        {...getOverrideProps(overrides, "clicks")}
      ></TextField>
      <TextField
        label="Steps"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={steps}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              startTime,
              endTime,
              clicks,
              steps: value,
              coEarned,
              isActive,
            };
            const result = onChange(modelFields);
            value = result?.steps ?? value;
          }
          if (errors.steps?.hasError) {
            runValidationTasks("steps", value);
          }
          setSteps(value);
        }}
        onBlur={() => runValidationTasks("steps", steps)}
        errorMessage={errors.steps?.errorMessage}
        hasError={errors.steps?.hasError}
        {...getOverrideProps(overrides, "steps")}
      ></TextField>
      <TextField
        label="Co earned"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={coEarned}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              startTime,
              endTime,
              clicks,
              steps,
              coEarned: value,
              isActive,
            };
            const result = onChange(modelFields);
            value = result?.coEarned ?? value;
          }
          if (errors.coEarned?.hasError) {
            runValidationTasks("coEarned", value);
          }
          setCoEarned(value);
        }}
        onBlur={() => runValidationTasks("coEarned", coEarned)}
        errorMessage={errors.coEarned?.errorMessage}
        hasError={errors.coEarned?.hasError}
        {...getOverrideProps(overrides, "coEarned")}
      ></TextField>
      <SwitchField
        label="Is active"
        defaultChecked={false}
        isDisabled={false}
        isChecked={isActive}
        onChange={(e) => {
          let value = e.target.checked;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              startTime,
              endTime,
              clicks,
              steps,
              coEarned,
              isActive: value,
            };
            const result = onChange(modelFields);
            value = result?.isActive ?? value;
          }
          if (errors.isActive?.hasError) {
            runValidationTasks("isActive", value);
          }
          setIsActive(value);
        }}
        onBlur={() => runValidationTasks("isActive", isActive)}
        errorMessage={errors.isActive?.errorMessage}
        hasError={errors.isActive?.hasError}
        {...getOverrideProps(overrides, "isActive")}
      ></SwitchField>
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
          isDisabled={!(idProp || miningSessionModelProp)}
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
              !(idProp || miningSessionModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
