/* eslint-disable */
"use client";
import * as React from "react";
import {
  Button,
  Flex,
  Grid,
  TextAreaField,
  TextField,
} from "@aws-amplify/ui-react";
import { fetchByPath, getOverrideProps, validateField } from "./utils";
import { generateClient } from "aws-amplify/api";
import { getMiningRate } from "./graphql/queries";
import { updateMiningRate } from "./graphql/mutations";
const client = generateClient();
export default function MiningRateUpdateForm(props) {
  const {
    id: idProp,
    miningRate: miningRateModelProp,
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
    baseRates: "",
    boosters: "",
    bonuses: "",
    totalRate: "",
    lastCalculated: "",
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [userId, setUserId] = React.useState(initialValues.userId);
  const [baseRates, setBaseRates] = React.useState(initialValues.baseRates);
  const [boosters, setBoosters] = React.useState(initialValues.boosters);
  const [bonuses, setBonuses] = React.useState(initialValues.bonuses);
  const [totalRate, setTotalRate] = React.useState(initialValues.totalRate);
  const [lastCalculated, setLastCalculated] = React.useState(
    initialValues.lastCalculated
  );
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = miningRateRecord
      ? { ...initialValues, ...miningRateRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setUserId(cleanValues.userId);
    setBaseRates(
      typeof cleanValues.baseRates === "string" ||
        cleanValues.baseRates === null
        ? cleanValues.baseRates
        : JSON.stringify(cleanValues.baseRates)
    );
    setBoosters(
      typeof cleanValues.boosters === "string" || cleanValues.boosters === null
        ? cleanValues.boosters
        : JSON.stringify(cleanValues.boosters)
    );
    setBonuses(
      typeof cleanValues.bonuses === "string" || cleanValues.bonuses === null
        ? cleanValues.bonuses
        : JSON.stringify(cleanValues.bonuses)
    );
    setTotalRate(cleanValues.totalRate);
    setLastCalculated(cleanValues.lastCalculated);
    setErrors({});
  };
  const [miningRateRecord, setMiningRateRecord] =
    React.useState(miningRateModelProp);
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getMiningRate.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getMiningRate
        : miningRateModelProp;
      setMiningRateRecord(record);
    };
    queryData();
  }, [idProp, miningRateModelProp]);
  React.useEffect(resetStateValues, [miningRateRecord]);
  const validations = {
    owner: [],
    userId: [{ type: "Required" }],
    baseRates: [{ type: "Required" }, { type: "JSON" }],
    boosters: [{ type: "Required" }, { type: "JSON" }],
    bonuses: [{ type: "Required" }, { type: "JSON" }],
    totalRate: [{ type: "Required" }],
    lastCalculated: [{ type: "Required" }],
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
          baseRates,
          boosters,
          bonuses,
          totalRate,
          lastCalculated,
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
            query: updateMiningRate.replaceAll("__typename", ""),
            variables: {
              input: {
                id: miningRateRecord.id,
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
      {...getOverrideProps(overrides, "MiningRateUpdateForm")}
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
              baseRates,
              boosters,
              bonuses,
              totalRate,
              lastCalculated,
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
              baseRates,
              boosters,
              bonuses,
              totalRate,
              lastCalculated,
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
      <TextAreaField
        label="Base rates"
        isRequired={true}
        isReadOnly={false}
        value={baseRates}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              baseRates: value,
              boosters,
              bonuses,
              totalRate,
              lastCalculated,
            };
            const result = onChange(modelFields);
            value = result?.baseRates ?? value;
          }
          if (errors.baseRates?.hasError) {
            runValidationTasks("baseRates", value);
          }
          setBaseRates(value);
        }}
        onBlur={() => runValidationTasks("baseRates", baseRates)}
        errorMessage={errors.baseRates?.errorMessage}
        hasError={errors.baseRates?.hasError}
        {...getOverrideProps(overrides, "baseRates")}
      ></TextAreaField>
      <TextAreaField
        label="Boosters"
        isRequired={true}
        isReadOnly={false}
        value={boosters}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              baseRates,
              boosters: value,
              bonuses,
              totalRate,
              lastCalculated,
            };
            const result = onChange(modelFields);
            value = result?.boosters ?? value;
          }
          if (errors.boosters?.hasError) {
            runValidationTasks("boosters", value);
          }
          setBoosters(value);
        }}
        onBlur={() => runValidationTasks("boosters", boosters)}
        errorMessage={errors.boosters?.errorMessage}
        hasError={errors.boosters?.hasError}
        {...getOverrideProps(overrides, "boosters")}
      ></TextAreaField>
      <TextAreaField
        label="Bonuses"
        isRequired={true}
        isReadOnly={false}
        value={bonuses}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              baseRates,
              boosters,
              bonuses: value,
              totalRate,
              lastCalculated,
            };
            const result = onChange(modelFields);
            value = result?.bonuses ?? value;
          }
          if (errors.bonuses?.hasError) {
            runValidationTasks("bonuses", value);
          }
          setBonuses(value);
        }}
        onBlur={() => runValidationTasks("bonuses", bonuses)}
        errorMessage={errors.bonuses?.errorMessage}
        hasError={errors.bonuses?.hasError}
        {...getOverrideProps(overrides, "bonuses")}
      ></TextAreaField>
      <TextField
        label="Total rate"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={totalRate}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              baseRates,
              boosters,
              bonuses,
              totalRate: value,
              lastCalculated,
            };
            const result = onChange(modelFields);
            value = result?.totalRate ?? value;
          }
          if (errors.totalRate?.hasError) {
            runValidationTasks("totalRate", value);
          }
          setTotalRate(value);
        }}
        onBlur={() => runValidationTasks("totalRate", totalRate)}
        errorMessage={errors.totalRate?.errorMessage}
        hasError={errors.totalRate?.hasError}
        {...getOverrideProps(overrides, "totalRate")}
      ></TextField>
      <TextField
        label="Last calculated"
        isRequired={true}
        isReadOnly={false}
        type="datetime-local"
        value={lastCalculated && convertToLocal(new Date(lastCalculated))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              baseRates,
              boosters,
              bonuses,
              totalRate,
              lastCalculated: value,
            };
            const result = onChange(modelFields);
            value = result?.lastCalculated ?? value;
          }
          if (errors.lastCalculated?.hasError) {
            runValidationTasks("lastCalculated", value);
          }
          setLastCalculated(value);
        }}
        onBlur={() => runValidationTasks("lastCalculated", lastCalculated)}
        errorMessage={errors.lastCalculated?.errorMessage}
        hasError={errors.lastCalculated?.hasError}
        {...getOverrideProps(overrides, "lastCalculated")}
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
          isDisabled={!(idProp || miningRateModelProp)}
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
              !(idProp || miningRateModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
