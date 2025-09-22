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
import { getMiningReward } from "./graphql/queries";
import { updateMiningReward } from "./graphql/mutations";
const client = generateClient();
export default function MiningRewardUpdateForm(props) {
  const {
    id: idProp,
    miningReward: miningRewardModelProp,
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
    baseReward: "",
    boosterMultiplier: "",
    bonusMultiplier: "",
    finalReward: "",
    stepsCount: "",
    clicksCount: "",
    circleOfTrustMembers: "",
    bondsCount: "",
    streakDays: "",
    walletConnected: false,
    calculatedAt: "",
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [userId, setUserId] = React.useState(initialValues.userId);
  const [date, setDate] = React.useState(initialValues.date);
  const [baseReward, setBaseReward] = React.useState(initialValues.baseReward);
  const [boosterMultiplier, setBoosterMultiplier] = React.useState(
    initialValues.boosterMultiplier
  );
  const [bonusMultiplier, setBonusMultiplier] = React.useState(
    initialValues.bonusMultiplier
  );
  const [finalReward, setFinalReward] = React.useState(
    initialValues.finalReward
  );
  const [stepsCount, setStepsCount] = React.useState(initialValues.stepsCount);
  const [clicksCount, setClicksCount] = React.useState(
    initialValues.clicksCount
  );
  const [circleOfTrustMembers, setCircleOfTrustMembers] = React.useState(
    initialValues.circleOfTrustMembers
  );
  const [bondsCount, setBondsCount] = React.useState(initialValues.bondsCount);
  const [streakDays, setStreakDays] = React.useState(initialValues.streakDays);
  const [walletConnected, setWalletConnected] = React.useState(
    initialValues.walletConnected
  );
  const [calculatedAt, setCalculatedAt] = React.useState(
    initialValues.calculatedAt
  );
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = miningRewardRecord
      ? { ...initialValues, ...miningRewardRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setUserId(cleanValues.userId);
    setDate(cleanValues.date);
    setBaseReward(cleanValues.baseReward);
    setBoosterMultiplier(cleanValues.boosterMultiplier);
    setBonusMultiplier(cleanValues.bonusMultiplier);
    setFinalReward(cleanValues.finalReward);
    setStepsCount(cleanValues.stepsCount);
    setClicksCount(cleanValues.clicksCount);
    setCircleOfTrustMembers(cleanValues.circleOfTrustMembers);
    setBondsCount(cleanValues.bondsCount);
    setStreakDays(cleanValues.streakDays);
    setWalletConnected(cleanValues.walletConnected);
    setCalculatedAt(cleanValues.calculatedAt);
    setErrors({});
  };
  const [miningRewardRecord, setMiningRewardRecord] = React.useState(
    miningRewardModelProp
  );
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getMiningReward.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getMiningReward
        : miningRewardModelProp;
      setMiningRewardRecord(record);
    };
    queryData();
  }, [idProp, miningRewardModelProp]);
  React.useEffect(resetStateValues, [miningRewardRecord]);
  const validations = {
    owner: [],
    userId: [{ type: "Required" }],
    date: [{ type: "Required" }],
    baseReward: [{ type: "Required" }],
    boosterMultiplier: [{ type: "Required" }],
    bonusMultiplier: [{ type: "Required" }],
    finalReward: [{ type: "Required" }],
    stepsCount: [],
    clicksCount: [],
    circleOfTrustMembers: [],
    bondsCount: [],
    streakDays: [],
    walletConnected: [],
    calculatedAt: [{ type: "Required" }],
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
          date,
          baseReward,
          boosterMultiplier,
          bonusMultiplier,
          finalReward,
          stepsCount: stepsCount ?? null,
          clicksCount: clicksCount ?? null,
          circleOfTrustMembers: circleOfTrustMembers ?? null,
          bondsCount: bondsCount ?? null,
          streakDays: streakDays ?? null,
          walletConnected: walletConnected ?? null,
          calculatedAt,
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
            query: updateMiningReward.replaceAll("__typename", ""),
            variables: {
              input: {
                id: miningRewardRecord.id,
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
      {...getOverrideProps(overrides, "MiningRewardUpdateForm")}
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
              baseReward,
              boosterMultiplier,
              bonusMultiplier,
              finalReward,
              stepsCount,
              clicksCount,
              circleOfTrustMembers,
              bondsCount,
              streakDays,
              walletConnected,
              calculatedAt,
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
              baseReward,
              boosterMultiplier,
              bonusMultiplier,
              finalReward,
              stepsCount,
              clicksCount,
              circleOfTrustMembers,
              bondsCount,
              streakDays,
              walletConnected,
              calculatedAt,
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
              baseReward,
              boosterMultiplier,
              bonusMultiplier,
              finalReward,
              stepsCount,
              clicksCount,
              circleOfTrustMembers,
              bondsCount,
              streakDays,
              walletConnected,
              calculatedAt,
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
        label="Base reward"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={baseReward}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              baseReward: value,
              boosterMultiplier,
              bonusMultiplier,
              finalReward,
              stepsCount,
              clicksCount,
              circleOfTrustMembers,
              bondsCount,
              streakDays,
              walletConnected,
              calculatedAt,
            };
            const result = onChange(modelFields);
            value = result?.baseReward ?? value;
          }
          if (errors.baseReward?.hasError) {
            runValidationTasks("baseReward", value);
          }
          setBaseReward(value);
        }}
        onBlur={() => runValidationTasks("baseReward", baseReward)}
        errorMessage={errors.baseReward?.errorMessage}
        hasError={errors.baseReward?.hasError}
        {...getOverrideProps(overrides, "baseReward")}
      ></TextField>
      <TextField
        label="Booster multiplier"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={boosterMultiplier}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              baseReward,
              boosterMultiplier: value,
              bonusMultiplier,
              finalReward,
              stepsCount,
              clicksCount,
              circleOfTrustMembers,
              bondsCount,
              streakDays,
              walletConnected,
              calculatedAt,
            };
            const result = onChange(modelFields);
            value = result?.boosterMultiplier ?? value;
          }
          if (errors.boosterMultiplier?.hasError) {
            runValidationTasks("boosterMultiplier", value);
          }
          setBoosterMultiplier(value);
        }}
        onBlur={() =>
          runValidationTasks("boosterMultiplier", boosterMultiplier)
        }
        errorMessage={errors.boosterMultiplier?.errorMessage}
        hasError={errors.boosterMultiplier?.hasError}
        {...getOverrideProps(overrides, "boosterMultiplier")}
      ></TextField>
      <TextField
        label="Bonus multiplier"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={bonusMultiplier}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              baseReward,
              boosterMultiplier,
              bonusMultiplier: value,
              finalReward,
              stepsCount,
              clicksCount,
              circleOfTrustMembers,
              bondsCount,
              streakDays,
              walletConnected,
              calculatedAt,
            };
            const result = onChange(modelFields);
            value = result?.bonusMultiplier ?? value;
          }
          if (errors.bonusMultiplier?.hasError) {
            runValidationTasks("bonusMultiplier", value);
          }
          setBonusMultiplier(value);
        }}
        onBlur={() => runValidationTasks("bonusMultiplier", bonusMultiplier)}
        errorMessage={errors.bonusMultiplier?.errorMessage}
        hasError={errors.bonusMultiplier?.hasError}
        {...getOverrideProps(overrides, "bonusMultiplier")}
      ></TextField>
      <TextField
        label="Final reward"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={finalReward}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              baseReward,
              boosterMultiplier,
              bonusMultiplier,
              finalReward: value,
              stepsCount,
              clicksCount,
              circleOfTrustMembers,
              bondsCount,
              streakDays,
              walletConnected,
              calculatedAt,
            };
            const result = onChange(modelFields);
            value = result?.finalReward ?? value;
          }
          if (errors.finalReward?.hasError) {
            runValidationTasks("finalReward", value);
          }
          setFinalReward(value);
        }}
        onBlur={() => runValidationTasks("finalReward", finalReward)}
        errorMessage={errors.finalReward?.errorMessage}
        hasError={errors.finalReward?.hasError}
        {...getOverrideProps(overrides, "finalReward")}
      ></TextField>
      <TextField
        label="Steps count"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={stepsCount}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              baseReward,
              boosterMultiplier,
              bonusMultiplier,
              finalReward,
              stepsCount: value,
              clicksCount,
              circleOfTrustMembers,
              bondsCount,
              streakDays,
              walletConnected,
              calculatedAt,
            };
            const result = onChange(modelFields);
            value = result?.stepsCount ?? value;
          }
          if (errors.stepsCount?.hasError) {
            runValidationTasks("stepsCount", value);
          }
          setStepsCount(value);
        }}
        onBlur={() => runValidationTasks("stepsCount", stepsCount)}
        errorMessage={errors.stepsCount?.errorMessage}
        hasError={errors.stepsCount?.hasError}
        {...getOverrideProps(overrides, "stepsCount")}
      ></TextField>
      <TextField
        label="Clicks count"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={clicksCount}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              baseReward,
              boosterMultiplier,
              bonusMultiplier,
              finalReward,
              stepsCount,
              clicksCount: value,
              circleOfTrustMembers,
              bondsCount,
              streakDays,
              walletConnected,
              calculatedAt,
            };
            const result = onChange(modelFields);
            value = result?.clicksCount ?? value;
          }
          if (errors.clicksCount?.hasError) {
            runValidationTasks("clicksCount", value);
          }
          setClicksCount(value);
        }}
        onBlur={() => runValidationTasks("clicksCount", clicksCount)}
        errorMessage={errors.clicksCount?.errorMessage}
        hasError={errors.clicksCount?.hasError}
        {...getOverrideProps(overrides, "clicksCount")}
      ></TextField>
      <TextField
        label="Circle of trust members"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={circleOfTrustMembers}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              baseReward,
              boosterMultiplier,
              bonusMultiplier,
              finalReward,
              stepsCount,
              clicksCount,
              circleOfTrustMembers: value,
              bondsCount,
              streakDays,
              walletConnected,
              calculatedAt,
            };
            const result = onChange(modelFields);
            value = result?.circleOfTrustMembers ?? value;
          }
          if (errors.circleOfTrustMembers?.hasError) {
            runValidationTasks("circleOfTrustMembers", value);
          }
          setCircleOfTrustMembers(value);
        }}
        onBlur={() =>
          runValidationTasks("circleOfTrustMembers", circleOfTrustMembers)
        }
        errorMessage={errors.circleOfTrustMembers?.errorMessage}
        hasError={errors.circleOfTrustMembers?.hasError}
        {...getOverrideProps(overrides, "circleOfTrustMembers")}
      ></TextField>
      <TextField
        label="Bonds count"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={bondsCount}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              baseReward,
              boosterMultiplier,
              bonusMultiplier,
              finalReward,
              stepsCount,
              clicksCount,
              circleOfTrustMembers,
              bondsCount: value,
              streakDays,
              walletConnected,
              calculatedAt,
            };
            const result = onChange(modelFields);
            value = result?.bondsCount ?? value;
          }
          if (errors.bondsCount?.hasError) {
            runValidationTasks("bondsCount", value);
          }
          setBondsCount(value);
        }}
        onBlur={() => runValidationTasks("bondsCount", bondsCount)}
        errorMessage={errors.bondsCount?.errorMessage}
        hasError={errors.bondsCount?.hasError}
        {...getOverrideProps(overrides, "bondsCount")}
      ></TextField>
      <TextField
        label="Streak days"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={streakDays}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              baseReward,
              boosterMultiplier,
              bonusMultiplier,
              finalReward,
              stepsCount,
              clicksCount,
              circleOfTrustMembers,
              bondsCount,
              streakDays: value,
              walletConnected,
              calculatedAt,
            };
            const result = onChange(modelFields);
            value = result?.streakDays ?? value;
          }
          if (errors.streakDays?.hasError) {
            runValidationTasks("streakDays", value);
          }
          setStreakDays(value);
        }}
        onBlur={() => runValidationTasks("streakDays", streakDays)}
        errorMessage={errors.streakDays?.errorMessage}
        hasError={errors.streakDays?.hasError}
        {...getOverrideProps(overrides, "streakDays")}
      ></TextField>
      <SwitchField
        label="Wallet connected"
        defaultChecked={false}
        isDisabled={false}
        isChecked={walletConnected}
        onChange={(e) => {
          let value = e.target.checked;
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              baseReward,
              boosterMultiplier,
              bonusMultiplier,
              finalReward,
              stepsCount,
              clicksCount,
              circleOfTrustMembers,
              bondsCount,
              streakDays,
              walletConnected: value,
              calculatedAt,
            };
            const result = onChange(modelFields);
            value = result?.walletConnected ?? value;
          }
          if (errors.walletConnected?.hasError) {
            runValidationTasks("walletConnected", value);
          }
          setWalletConnected(value);
        }}
        onBlur={() => runValidationTasks("walletConnected", walletConnected)}
        errorMessage={errors.walletConnected?.errorMessage}
        hasError={errors.walletConnected?.hasError}
        {...getOverrideProps(overrides, "walletConnected")}
      ></SwitchField>
      <TextField
        label="Calculated at"
        isRequired={true}
        isReadOnly={false}
        type="datetime-local"
        value={calculatedAt && convertToLocal(new Date(calculatedAt))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              owner,
              userId,
              date,
              baseReward,
              boosterMultiplier,
              bonusMultiplier,
              finalReward,
              stepsCount,
              clicksCount,
              circleOfTrustMembers,
              bondsCount,
              streakDays,
              walletConnected,
              calculatedAt: value,
            };
            const result = onChange(modelFields);
            value = result?.calculatedAt ?? value;
          }
          if (errors.calculatedAt?.hasError) {
            runValidationTasks("calculatedAt", value);
          }
          setCalculatedAt(value);
        }}
        onBlur={() => runValidationTasks("calculatedAt", calculatedAt)}
        errorMessage={errors.calculatedAt?.errorMessage}
        hasError={errors.calculatedAt?.hasError}
        {...getOverrideProps(overrides, "calculatedAt")}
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
          isDisabled={!(idProp || miningRewardModelProp)}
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
              !(idProp || miningRewardModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
