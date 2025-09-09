/* eslint-disable */
"use client";
import * as React from "react";
import { Button, Flex, Grid, TextField } from "@aws-amplify/ui-react";
import { fetchByPath, getOverrideProps, validateField } from "./utils";
import { generateClient } from "aws-amplify/api";
import { getGlobalStats } from "./graphql/queries";
import { updateGlobalStats } from "./graphql/mutations";
const client = generateClient();
export default function GlobalStatsUpdateForm(props) {
  const {
    id: idProp,
    globalStats: globalStatsModelProp,
    onSuccess,
    onError,
    onSubmit,
    onValidate,
    onChange,
    overrides,
    ...rest
  } = props;
  const initialValues = {
    id: "",
    snekBurned: "",
    coDispensed: "",
    totalNewUsers: "",
    totalPlatformCO: "",
    dailyPlatformClicks: "",
    lastUpdated: "",
  };
  const [id, setId] = React.useState(initialValues.id);
  const [snekBurned, setSnekBurned] = React.useState(initialValues.snekBurned);
  const [coDispensed, setCoDispensed] = React.useState(
    initialValues.coDispensed
  );
  const [totalNewUsers, setTotalNewUsers] = React.useState(
    initialValues.totalNewUsers
  );
  const [totalPlatformCO, setTotalPlatformCO] = React.useState(
    initialValues.totalPlatformCO
  );
  const [dailyPlatformClicks, setDailyPlatformClicks] = React.useState(
    initialValues.dailyPlatformClicks
  );
  const [lastUpdated, setLastUpdated] = React.useState(
    initialValues.lastUpdated
  );
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = globalStatsRecord
      ? { ...initialValues, ...globalStatsRecord }
      : initialValues;
    setId(cleanValues.id);
    setSnekBurned(cleanValues.snekBurned);
    setCoDispensed(cleanValues.coDispensed);
    setTotalNewUsers(cleanValues.totalNewUsers);
    setTotalPlatformCO(cleanValues.totalPlatformCO);
    setDailyPlatformClicks(cleanValues.dailyPlatformClicks);
    setLastUpdated(cleanValues.lastUpdated);
    setErrors({});
  };
  const [globalStatsRecord, setGlobalStatsRecord] =
    React.useState(globalStatsModelProp);
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getGlobalStats.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getGlobalStats
        : globalStatsModelProp;
      setGlobalStatsRecord(record);
    };
    queryData();
  }, [idProp, globalStatsModelProp]);
  React.useEffect(resetStateValues, [globalStatsRecord]);
  const validations = {
    id: [{ type: "Required" }],
    snekBurned: [{ type: "Required" }],
    coDispensed: [{ type: "Required" }],
    totalNewUsers: [{ type: "Required" }],
    totalPlatformCO: [{ type: "Required" }],
    dailyPlatformClicks: [{ type: "Required" }],
    lastUpdated: [{ type: "Required" }],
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
          id,
          snekBurned,
          coDispensed,
          totalNewUsers,
          totalPlatformCO,
          dailyPlatformClicks,
          lastUpdated,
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
            query: updateGlobalStats.replaceAll("__typename", ""),
            variables: {
              input: {
                id: globalStatsRecord.id,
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
      {...getOverrideProps(overrides, "GlobalStatsUpdateForm")}
      {...rest}
    >
      <TextField
        label="Id"
        isRequired={true}
        isReadOnly={true}
        value={id}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              id: value,
              snekBurned,
              coDispensed,
              totalNewUsers,
              totalPlatformCO,
              dailyPlatformClicks,
              lastUpdated,
            };
            const result = onChange(modelFields);
            value = result?.id ?? value;
          }
          if (errors.id?.hasError) {
            runValidationTasks("id", value);
          }
          setId(value);
        }}
        onBlur={() => runValidationTasks("id", id)}
        errorMessage={errors.id?.errorMessage}
        hasError={errors.id?.hasError}
        {...getOverrideProps(overrides, "id")}
      ></TextField>
      <TextField
        label="Snek burned"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={snekBurned}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              id,
              snekBurned: value,
              coDispensed,
              totalNewUsers,
              totalPlatformCO,
              dailyPlatformClicks,
              lastUpdated,
            };
            const result = onChange(modelFields);
            value = result?.snekBurned ?? value;
          }
          if (errors.snekBurned?.hasError) {
            runValidationTasks("snekBurned", value);
          }
          setSnekBurned(value);
        }}
        onBlur={() => runValidationTasks("snekBurned", snekBurned)}
        errorMessage={errors.snekBurned?.errorMessage}
        hasError={errors.snekBurned?.hasError}
        {...getOverrideProps(overrides, "snekBurned")}
      ></TextField>
      <TextField
        label="Co dispensed"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={coDispensed}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              id,
              snekBurned,
              coDispensed: value,
              totalNewUsers,
              totalPlatformCO,
              dailyPlatformClicks,
              lastUpdated,
            };
            const result = onChange(modelFields);
            value = result?.coDispensed ?? value;
          }
          if (errors.coDispensed?.hasError) {
            runValidationTasks("coDispensed", value);
          }
          setCoDispensed(value);
        }}
        onBlur={() => runValidationTasks("coDispensed", coDispensed)}
        errorMessage={errors.coDispensed?.errorMessage}
        hasError={errors.coDispensed?.hasError}
        {...getOverrideProps(overrides, "coDispensed")}
      ></TextField>
      <TextField
        label="Total new users"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={totalNewUsers}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              id,
              snekBurned,
              coDispensed,
              totalNewUsers: value,
              totalPlatformCO,
              dailyPlatformClicks,
              lastUpdated,
            };
            const result = onChange(modelFields);
            value = result?.totalNewUsers ?? value;
          }
          if (errors.totalNewUsers?.hasError) {
            runValidationTasks("totalNewUsers", value);
          }
          setTotalNewUsers(value);
        }}
        onBlur={() => runValidationTasks("totalNewUsers", totalNewUsers)}
        errorMessage={errors.totalNewUsers?.errorMessage}
        hasError={errors.totalNewUsers?.hasError}
        {...getOverrideProps(overrides, "totalNewUsers")}
      ></TextField>
      <TextField
        label="Total platform co"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={totalPlatformCO}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              id,
              snekBurned,
              coDispensed,
              totalNewUsers,
              totalPlatformCO: value,
              dailyPlatformClicks,
              lastUpdated,
            };
            const result = onChange(modelFields);
            value = result?.totalPlatformCO ?? value;
          }
          if (errors.totalPlatformCO?.hasError) {
            runValidationTasks("totalPlatformCO", value);
          }
          setTotalPlatformCO(value);
        }}
        onBlur={() => runValidationTasks("totalPlatformCO", totalPlatformCO)}
        errorMessage={errors.totalPlatformCO?.errorMessage}
        hasError={errors.totalPlatformCO?.hasError}
        {...getOverrideProps(overrides, "totalPlatformCO")}
      ></TextField>
      <TextField
        label="Daily platform clicks"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={dailyPlatformClicks}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              id,
              snekBurned,
              coDispensed,
              totalNewUsers,
              totalPlatformCO,
              dailyPlatformClicks: value,
              lastUpdated,
            };
            const result = onChange(modelFields);
            value = result?.dailyPlatformClicks ?? value;
          }
          if (errors.dailyPlatformClicks?.hasError) {
            runValidationTasks("dailyPlatformClicks", value);
          }
          setDailyPlatformClicks(value);
        }}
        onBlur={() =>
          runValidationTasks("dailyPlatformClicks", dailyPlatformClicks)
        }
        errorMessage={errors.dailyPlatformClicks?.errorMessage}
        hasError={errors.dailyPlatformClicks?.hasError}
        {...getOverrideProps(overrides, "dailyPlatformClicks")}
      ></TextField>
      <TextField
        label="Last updated"
        isRequired={true}
        isReadOnly={false}
        type="datetime-local"
        value={lastUpdated && convertToLocal(new Date(lastUpdated))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              id,
              snekBurned,
              coDispensed,
              totalNewUsers,
              totalPlatformCO,
              dailyPlatformClicks,
              lastUpdated: value,
            };
            const result = onChange(modelFields);
            value = result?.lastUpdated ?? value;
          }
          if (errors.lastUpdated?.hasError) {
            runValidationTasks("lastUpdated", value);
          }
          setLastUpdated(value);
        }}
        onBlur={() => runValidationTasks("lastUpdated", lastUpdated)}
        errorMessage={errors.lastUpdated?.errorMessage}
        hasError={errors.lastUpdated?.hasError}
        {...getOverrideProps(overrides, "lastUpdated")}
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
          isDisabled={!(idProp || globalStatsModelProp)}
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
              !(idProp || globalStatsModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
