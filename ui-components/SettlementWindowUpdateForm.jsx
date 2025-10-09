/* eslint-disable */
"use client";
import * as React from "react";
import {
  Badge,
  Button,
  Divider,
  Flex,
  Grid,
  Icon,
  ScrollView,
  SwitchField,
  Text,
  TextField,
  useTheme,
} from "@aws-amplify/ui-react";
import { fetchByPath, getOverrideProps, validateField } from "./utils";
import { generateClient } from "aws-amplify/api";
import { getSettlementWindow } from "./graphql/queries";
import { updateSettlementWindow } from "./graphql/mutations";
const client = generateClient();
function ArrayField({
  items = [],
  onChange,
  label,
  inputFieldRef,
  children,
  hasError,
  setFieldValue,
  currentFieldValue,
  defaultFieldValue,
  lengthLimit,
  getBadgeText,
  runValidationTasks,
  errorMessage,
}) {
  const labelElement = <Text>{label}</Text>;
  const {
    tokens: {
      components: {
        fieldmessages: { error: errorStyles },
      },
    },
  } = useTheme();
  const [selectedBadgeIndex, setSelectedBadgeIndex] = React.useState();
  const [isEditing, setIsEditing] = React.useState();
  React.useEffect(() => {
    if (isEditing) {
      inputFieldRef?.current?.focus();
    }
  }, [isEditing]);
  const removeItem = async (removeIndex) => {
    const newItems = items.filter((value, index) => index !== removeIndex);
    await onChange(newItems);
    setSelectedBadgeIndex(undefined);
  };
  const addItem = async () => {
    const { hasError } = runValidationTasks();
    if (
      currentFieldValue !== undefined &&
      currentFieldValue !== null &&
      currentFieldValue !== "" &&
      !hasError
    ) {
      const newItems = [...items];
      if (selectedBadgeIndex !== undefined) {
        newItems[selectedBadgeIndex] = currentFieldValue;
        setSelectedBadgeIndex(undefined);
      } else {
        newItems.push(currentFieldValue);
      }
      await onChange(newItems);
      setIsEditing(false);
    }
  };
  const arraySection = (
    <React.Fragment>
      {!!items?.length && (
        <ScrollView height="inherit" width="inherit" maxHeight={"7rem"}>
          {items.map((value, index) => {
            return (
              <Badge
                key={index}
                style={{
                  cursor: "pointer",
                  alignItems: "center",
                  marginRight: 3,
                  marginTop: 3,
                  backgroundColor:
                    index === selectedBadgeIndex ? "#B8CEF9" : "",
                }}
                onClick={() => {
                  setSelectedBadgeIndex(index);
                  setFieldValue(items[index]);
                  setIsEditing(true);
                }}
              >
                {getBadgeText ? getBadgeText(value) : value.toString()}
                <Icon
                  style={{
                    cursor: "pointer",
                    paddingLeft: 3,
                    width: 20,
                    height: 20,
                  }}
                  viewBox={{ width: 20, height: 20 }}
                  paths={[
                    {
                      d: "M10 10l5.09-5.09L10 10l5.09 5.09L10 10zm0 0L4.91 4.91 10 10l-5.09 5.09L10 10z",
                      stroke: "black",
                    },
                  ]}
                  ariaLabel="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    removeItem(index);
                  }}
                />
              </Badge>
            );
          })}
        </ScrollView>
      )}
      <Divider orientation="horizontal" marginTop={5} />
    </React.Fragment>
  );
  if (lengthLimit !== undefined && items.length >= lengthLimit && !isEditing) {
    return (
      <React.Fragment>
        {labelElement}
        {arraySection}
      </React.Fragment>
    );
  }
  return (
    <React.Fragment>
      {labelElement}
      {isEditing && children}
      {!isEditing ? (
        <>
          <Button
            onClick={() => {
              setIsEditing(true);
            }}
          >
            Add item
          </Button>
          {errorMessage && hasError && (
            <Text color={errorStyles.color} fontSize={errorStyles.fontSize}>
              {errorMessage}
            </Text>
          )}
        </>
      ) : (
        <Flex justifyContent="flex-end">
          {(currentFieldValue || isEditing) && (
            <Button
              children="Cancel"
              type="button"
              size="small"
              onClick={() => {
                setFieldValue(defaultFieldValue);
                setIsEditing(false);
                setSelectedBadgeIndex(undefined);
              }}
            ></Button>
          )}
          <Button size="small" variation="link" onClick={addItem}>
            {selectedBadgeIndex !== undefined ? "Save" : "Add"}
          </Button>
        </Flex>
      )}
      {arraySection}
    </React.Fragment>
  );
}
export default function SettlementWindowUpdateForm(props) {
  const {
    id: idProp,
    settlementWindow: settlementWindowModelProp,
    onSuccess,
    onError,
    onSubmit,
    onValidate,
    onChange,
    overrides,
    ...rest
  } = props;
  const initialValues = {
    windowId: "",
    startDate: "",
    endDate: "",
    isSettled: false,
    totalPlayDistributed: "",
    totalUsers: "",
    totalPoolAda: "",
    eligibleUserIds: [],
    settlementTimestamp: "",
    settledAt: "",
    cardanoEpoch: "",
    epochValidated: false,
  };
  const [windowId, setWindowId] = React.useState(initialValues.windowId);
  const [startDate, setStartDate] = React.useState(initialValues.startDate);
  const [endDate, setEndDate] = React.useState(initialValues.endDate);
  const [isSettled, setIsSettled] = React.useState(initialValues.isSettled);
  const [totalPlayDistributed, setTotalPlayDistributed] = React.useState(
    initialValues.totalPlayDistributed
  );
  const [totalUsers, setTotalUsers] = React.useState(initialValues.totalUsers);
  const [totalPoolAda, setTotalPoolAda] = React.useState(
    initialValues.totalPoolAda
  );
  const [eligibleUserIds, setEligibleUserIds] = React.useState(
    initialValues.eligibleUserIds
  );
  const [settlementTimestamp, setSettlementTimestamp] = React.useState(
    initialValues.settlementTimestamp
  );
  const [settledAt, setSettledAt] = React.useState(initialValues.settledAt);
  const [cardanoEpoch, setCardanoEpoch] = React.useState(
    initialValues.cardanoEpoch
  );
  const [epochValidated, setEpochValidated] = React.useState(
    initialValues.epochValidated
  );
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = settlementWindowRecord
      ? { ...initialValues, ...settlementWindowRecord }
      : initialValues;
    setWindowId(cleanValues.windowId);
    setStartDate(cleanValues.startDate);
    setEndDate(cleanValues.endDate);
    setIsSettled(cleanValues.isSettled);
    setTotalPlayDistributed(cleanValues.totalPlayDistributed);
    setTotalUsers(cleanValues.totalUsers);
    setTotalPoolAda(cleanValues.totalPoolAda);
    setEligibleUserIds(cleanValues.eligibleUserIds ?? []);
    setCurrentEligibleUserIdsValue("");
    setSettlementTimestamp(cleanValues.settlementTimestamp);
    setSettledAt(cleanValues.settledAt);
    setCardanoEpoch(cleanValues.cardanoEpoch);
    setEpochValidated(cleanValues.epochValidated);
    setErrors({});
  };
  const [settlementWindowRecord, setSettlementWindowRecord] = React.useState(
    settlementWindowModelProp
  );
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getSettlementWindow.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getSettlementWindow
        : settlementWindowModelProp;
      setSettlementWindowRecord(record);
    };
    queryData();
  }, [idProp, settlementWindowModelProp]);
  React.useEffect(resetStateValues, [settlementWindowRecord]);
  const [currentEligibleUserIdsValue, setCurrentEligibleUserIdsValue] =
    React.useState("");
  const eligibleUserIdsRef = React.createRef();
  const validations = {
    windowId: [{ type: "Required" }],
    startDate: [{ type: "Required" }],
    endDate: [{ type: "Required" }],
    isSettled: [{ type: "Required" }],
    totalPlayDistributed: [],
    totalUsers: [],
    totalPoolAda: [],
    eligibleUserIds: [],
    settlementTimestamp: [],
    settledAt: [],
    cardanoEpoch: [],
    epochValidated: [],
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
          windowId,
          startDate,
          endDate,
          isSettled,
          totalPlayDistributed: totalPlayDistributed ?? null,
          totalUsers: totalUsers ?? null,
          totalPoolAda: totalPoolAda ?? null,
          eligibleUserIds: eligibleUserIds ?? null,
          settlementTimestamp: settlementTimestamp ?? null,
          settledAt: settledAt ?? null,
          cardanoEpoch: cardanoEpoch ?? null,
          epochValidated: epochValidated ?? null,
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
            query: updateSettlementWindow.replaceAll("__typename", ""),
            variables: {
              input: {
                id: settlementWindowRecord.id,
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
      {...getOverrideProps(overrides, "SettlementWindowUpdateForm")}
      {...rest}
    >
      <TextField
        label="Window id"
        isRequired={true}
        isReadOnly={false}
        value={windowId}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              windowId: value,
              startDate,
              endDate,
              isSettled,
              totalPlayDistributed,
              totalUsers,
              totalPoolAda,
              eligibleUserIds,
              settlementTimestamp,
              settledAt,
              cardanoEpoch,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.windowId ?? value;
          }
          if (errors.windowId?.hasError) {
            runValidationTasks("windowId", value);
          }
          setWindowId(value);
        }}
        onBlur={() => runValidationTasks("windowId", windowId)}
        errorMessage={errors.windowId?.errorMessage}
        hasError={errors.windowId?.hasError}
        {...getOverrideProps(overrides, "windowId")}
      ></TextField>
      <TextField
        label="Start date"
        isRequired={true}
        isReadOnly={false}
        value={startDate}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              windowId,
              startDate: value,
              endDate,
              isSettled,
              totalPlayDistributed,
              totalUsers,
              totalPoolAda,
              eligibleUserIds,
              settlementTimestamp,
              settledAt,
              cardanoEpoch,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.startDate ?? value;
          }
          if (errors.startDate?.hasError) {
            runValidationTasks("startDate", value);
          }
          setStartDate(value);
        }}
        onBlur={() => runValidationTasks("startDate", startDate)}
        errorMessage={errors.startDate?.errorMessage}
        hasError={errors.startDate?.hasError}
        {...getOverrideProps(overrides, "startDate")}
      ></TextField>
      <TextField
        label="End date"
        isRequired={true}
        isReadOnly={false}
        value={endDate}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              windowId,
              startDate,
              endDate: value,
              isSettled,
              totalPlayDistributed,
              totalUsers,
              totalPoolAda,
              eligibleUserIds,
              settlementTimestamp,
              settledAt,
              cardanoEpoch,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.endDate ?? value;
          }
          if (errors.endDate?.hasError) {
            runValidationTasks("endDate", value);
          }
          setEndDate(value);
        }}
        onBlur={() => runValidationTasks("endDate", endDate)}
        errorMessage={errors.endDate?.errorMessage}
        hasError={errors.endDate?.hasError}
        {...getOverrideProps(overrides, "endDate")}
      ></TextField>
      <SwitchField
        label="Is settled"
        defaultChecked={false}
        isDisabled={false}
        isChecked={isSettled}
        onChange={(e) => {
          let value = e.target.checked;
          if (onChange) {
            const modelFields = {
              windowId,
              startDate,
              endDate,
              isSettled: value,
              totalPlayDistributed,
              totalUsers,
              totalPoolAda,
              eligibleUserIds,
              settlementTimestamp,
              settledAt,
              cardanoEpoch,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.isSettled ?? value;
          }
          if (errors.isSettled?.hasError) {
            runValidationTasks("isSettled", value);
          }
          setIsSettled(value);
        }}
        onBlur={() => runValidationTasks("isSettled", isSettled)}
        errorMessage={errors.isSettled?.errorMessage}
        hasError={errors.isSettled?.hasError}
        {...getOverrideProps(overrides, "isSettled")}
      ></SwitchField>
      <TextField
        label="Total play distributed"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={totalPlayDistributed}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              windowId,
              startDate,
              endDate,
              isSettled,
              totalPlayDistributed: value,
              totalUsers,
              totalPoolAda,
              eligibleUserIds,
              settlementTimestamp,
              settledAt,
              cardanoEpoch,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.totalPlayDistributed ?? value;
          }
          if (errors.totalPlayDistributed?.hasError) {
            runValidationTasks("totalPlayDistributed", value);
          }
          setTotalPlayDistributed(value);
        }}
        onBlur={() =>
          runValidationTasks("totalPlayDistributed", totalPlayDistributed)
        }
        errorMessage={errors.totalPlayDistributed?.errorMessage}
        hasError={errors.totalPlayDistributed?.hasError}
        {...getOverrideProps(overrides, "totalPlayDistributed")}
      ></TextField>
      <TextField
        label="Total users"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={totalUsers}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              windowId,
              startDate,
              endDate,
              isSettled,
              totalPlayDistributed,
              totalUsers: value,
              totalPoolAda,
              eligibleUserIds,
              settlementTimestamp,
              settledAt,
              cardanoEpoch,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.totalUsers ?? value;
          }
          if (errors.totalUsers?.hasError) {
            runValidationTasks("totalUsers", value);
          }
          setTotalUsers(value);
        }}
        onBlur={() => runValidationTasks("totalUsers", totalUsers)}
        errorMessage={errors.totalUsers?.errorMessage}
        hasError={errors.totalUsers?.hasError}
        {...getOverrideProps(overrides, "totalUsers")}
      ></TextField>
      <TextField
        label="Total pool ada"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={totalPoolAda}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              windowId,
              startDate,
              endDate,
              isSettled,
              totalPlayDistributed,
              totalUsers,
              totalPoolAda: value,
              eligibleUserIds,
              settlementTimestamp,
              settledAt,
              cardanoEpoch,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.totalPoolAda ?? value;
          }
          if (errors.totalPoolAda?.hasError) {
            runValidationTasks("totalPoolAda", value);
          }
          setTotalPoolAda(value);
        }}
        onBlur={() => runValidationTasks("totalPoolAda", totalPoolAda)}
        errorMessage={errors.totalPoolAda?.errorMessage}
        hasError={errors.totalPoolAda?.hasError}
        {...getOverrideProps(overrides, "totalPoolAda")}
      ></TextField>
      <ArrayField
        onChange={async (items) => {
          let values = items;
          if (onChange) {
            const modelFields = {
              windowId,
              startDate,
              endDate,
              isSettled,
              totalPlayDistributed,
              totalUsers,
              totalPoolAda,
              eligibleUserIds: values,
              settlementTimestamp,
              settledAt,
              cardanoEpoch,
              epochValidated,
            };
            const result = onChange(modelFields);
            values = result?.eligibleUserIds ?? values;
          }
          setEligibleUserIds(values);
          setCurrentEligibleUserIdsValue("");
        }}
        currentFieldValue={currentEligibleUserIdsValue}
        label={"Eligible user ids"}
        items={eligibleUserIds}
        hasError={errors?.eligibleUserIds?.hasError}
        runValidationTasks={async () =>
          await runValidationTasks(
            "eligibleUserIds",
            currentEligibleUserIdsValue
          )
        }
        errorMessage={errors?.eligibleUserIds?.errorMessage}
        setFieldValue={setCurrentEligibleUserIdsValue}
        inputFieldRef={eligibleUserIdsRef}
        defaultFieldValue={""}
      >
        <TextField
          label="Eligible user ids"
          isRequired={false}
          isReadOnly={false}
          value={currentEligibleUserIdsValue}
          onChange={(e) => {
            let { value } = e.target;
            if (errors.eligibleUserIds?.hasError) {
              runValidationTasks("eligibleUserIds", value);
            }
            setCurrentEligibleUserIdsValue(value);
          }}
          onBlur={() =>
            runValidationTasks("eligibleUserIds", currentEligibleUserIdsValue)
          }
          errorMessage={errors.eligibleUserIds?.errorMessage}
          hasError={errors.eligibleUserIds?.hasError}
          ref={eligibleUserIdsRef}
          labelHidden={true}
          {...getOverrideProps(overrides, "eligibleUserIds")}
        ></TextField>
      </ArrayField>
      <TextField
        label="Settlement timestamp"
        isRequired={false}
        isReadOnly={false}
        type="datetime-local"
        value={
          settlementTimestamp && convertToLocal(new Date(settlementTimestamp))
        }
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              windowId,
              startDate,
              endDate,
              isSettled,
              totalPlayDistributed,
              totalUsers,
              totalPoolAda,
              eligibleUserIds,
              settlementTimestamp: value,
              settledAt,
              cardanoEpoch,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.settlementTimestamp ?? value;
          }
          if (errors.settlementTimestamp?.hasError) {
            runValidationTasks("settlementTimestamp", value);
          }
          setSettlementTimestamp(value);
        }}
        onBlur={() =>
          runValidationTasks("settlementTimestamp", settlementTimestamp)
        }
        errorMessage={errors.settlementTimestamp?.errorMessage}
        hasError={errors.settlementTimestamp?.hasError}
        {...getOverrideProps(overrides, "settlementTimestamp")}
      ></TextField>
      <TextField
        label="Settled at"
        isRequired={false}
        isReadOnly={false}
        type="datetime-local"
        value={settledAt && convertToLocal(new Date(settledAt))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              windowId,
              startDate,
              endDate,
              isSettled,
              totalPlayDistributed,
              totalUsers,
              totalPoolAda,
              eligibleUserIds,
              settlementTimestamp,
              settledAt: value,
              cardanoEpoch,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.settledAt ?? value;
          }
          if (errors.settledAt?.hasError) {
            runValidationTasks("settledAt", value);
          }
          setSettledAt(value);
        }}
        onBlur={() => runValidationTasks("settledAt", settledAt)}
        errorMessage={errors.settledAt?.errorMessage}
        hasError={errors.settledAt?.hasError}
        {...getOverrideProps(overrides, "settledAt")}
      ></TextField>
      <TextField
        label="Cardano epoch"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={cardanoEpoch}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              windowId,
              startDate,
              endDate,
              isSettled,
              totalPlayDistributed,
              totalUsers,
              totalPoolAda,
              eligibleUserIds,
              settlementTimestamp,
              settledAt,
              cardanoEpoch: value,
              epochValidated,
            };
            const result = onChange(modelFields);
            value = result?.cardanoEpoch ?? value;
          }
          if (errors.cardanoEpoch?.hasError) {
            runValidationTasks("cardanoEpoch", value);
          }
          setCardanoEpoch(value);
        }}
        onBlur={() => runValidationTasks("cardanoEpoch", cardanoEpoch)}
        errorMessage={errors.cardanoEpoch?.errorMessage}
        hasError={errors.cardanoEpoch?.hasError}
        {...getOverrideProps(overrides, "cardanoEpoch")}
      ></TextField>
      <SwitchField
        label="Epoch validated"
        defaultChecked={false}
        isDisabled={false}
        isChecked={epochValidated}
        onChange={(e) => {
          let value = e.target.checked;
          if (onChange) {
            const modelFields = {
              windowId,
              startDate,
              endDate,
              isSettled,
              totalPlayDistributed,
              totalUsers,
              totalPoolAda,
              eligibleUserIds,
              settlementTimestamp,
              settledAt,
              cardanoEpoch,
              epochValidated: value,
            };
            const result = onChange(modelFields);
            value = result?.epochValidated ?? value;
          }
          if (errors.epochValidated?.hasError) {
            runValidationTasks("epochValidated", value);
          }
          setEpochValidated(value);
        }}
        onBlur={() => runValidationTasks("epochValidated", epochValidated)}
        errorMessage={errors.epochValidated?.errorMessage}
        hasError={errors.epochValidated?.hasError}
        {...getOverrideProps(overrides, "epochValidated")}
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
          isDisabled={!(idProp || settlementWindowModelProp)}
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
              !(idProp || settlementWindowModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
