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
import { getUser } from "./graphql/queries";
import { updateUser } from "./graphql/mutations";
const client = generateClient();
export default function UserUpdateForm(props) {
  const {
    id: idProp,
    user: userModelProp,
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
    email: "",
    username: "",
    profilePicture: "",
    totalCOEarned: "",
    onlineTime: "",
    cotOnlineCount: "",
    walletAddress: "",
    isStaking: false,
    stakePoolId: "",
    stakePoolName: "",
    stakeAmount: "",
    stakeEpochRegistered: "",
    lastStakingCheck: "",
  };
  const [owner, setOwner] = React.useState(initialValues.owner);
  const [email, setEmail] = React.useState(initialValues.email);
  const [username, setUsername] = React.useState(initialValues.username);
  const [profilePicture, setProfilePicture] = React.useState(
    initialValues.profilePicture
  );
  const [totalCOEarned, setTotalCOEarned] = React.useState(
    initialValues.totalCOEarned
  );
  const [onlineTime, setOnlineTime] = React.useState(initialValues.onlineTime);
  const [cotOnlineCount, setCotOnlineCount] = React.useState(
    initialValues.cotOnlineCount
  );
  const [walletAddress, setWalletAddress] = React.useState(
    initialValues.walletAddress
  );
  const [isStaking, setIsStaking] = React.useState(initialValues.isStaking);
  const [stakePoolId, setStakePoolId] = React.useState(
    initialValues.stakePoolId
  );
  const [stakePoolName, setStakePoolName] = React.useState(
    initialValues.stakePoolName
  );
  const [stakeAmount, setStakeAmount] = React.useState(
    initialValues.stakeAmount
  );
  const [stakeEpochRegistered, setStakeEpochRegistered] = React.useState(
    initialValues.stakeEpochRegistered
  );
  const [lastStakingCheck, setLastStakingCheck] = React.useState(
    initialValues.lastStakingCheck
  );
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = userRecord
      ? { ...initialValues, ...userRecord }
      : initialValues;
    setOwner(cleanValues.owner);
    setEmail(cleanValues.email);
    setUsername(cleanValues.username);
    setProfilePicture(cleanValues.profilePicture);
    setTotalCOEarned(cleanValues.totalCOEarned);
    setOnlineTime(cleanValues.onlineTime);
    setCotOnlineCount(cleanValues.cotOnlineCount);
    setWalletAddress(cleanValues.walletAddress);
    setIsStaking(cleanValues.isStaking);
    setStakePoolId(cleanValues.stakePoolId);
    setStakePoolName(cleanValues.stakePoolName);
    setStakeAmount(cleanValues.stakeAmount);
    setStakeEpochRegistered(cleanValues.stakeEpochRegistered);
    setLastStakingCheck(cleanValues.lastStakingCheck);
    setErrors({});
  };
  const [userRecord, setUserRecord] = React.useState(userModelProp);
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getUser.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getUser
        : userModelProp;
      setUserRecord(record);
    };
    queryData();
  }, [idProp, userModelProp]);
  React.useEffect(resetStateValues, [userRecord]);
  const validations = {
    owner: [],
    email: [{ type: "Required" }],
    username: [],
    profilePicture: [],
    totalCOEarned: [],
    onlineTime: [],
    cotOnlineCount: [],
    walletAddress: [],
    isStaking: [],
    stakePoolId: [],
    stakePoolName: [],
    stakeAmount: [],
    stakeEpochRegistered: [],
    lastStakingCheck: [],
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
          email,
          username: username ?? null,
          profilePicture: profilePicture ?? null,
          totalCOEarned: totalCOEarned ?? null,
          onlineTime: onlineTime ?? null,
          cotOnlineCount: cotOnlineCount ?? null,
          walletAddress: walletAddress ?? null,
          isStaking: isStaking ?? null,
          stakePoolId: stakePoolId ?? null,
          stakePoolName: stakePoolName ?? null,
          stakeAmount: stakeAmount ?? null,
          stakeEpochRegistered: stakeEpochRegistered ?? null,
          lastStakingCheck: lastStakingCheck ?? null,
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
            query: updateUser.replaceAll("__typename", ""),
            variables: {
              input: {
                id: userRecord.id,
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
      {...getOverrideProps(overrides, "UserUpdateForm")}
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
              email,
              username,
              profilePicture,
              totalCOEarned,
              onlineTime,
              cotOnlineCount,
              walletAddress,
              isStaking,
              stakePoolId,
              stakePoolName,
              stakeAmount,
              stakeEpochRegistered,
              lastStakingCheck,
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
        label="Email"
        isRequired={true}
        isReadOnly={false}
        value={email}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              email: value,
              username,
              profilePicture,
              totalCOEarned,
              onlineTime,
              cotOnlineCount,
              walletAddress,
              isStaking,
              stakePoolId,
              stakePoolName,
              stakeAmount,
              stakeEpochRegistered,
              lastStakingCheck,
            };
            const result = onChange(modelFields);
            value = result?.email ?? value;
          }
          if (errors.email?.hasError) {
            runValidationTasks("email", value);
          }
          setEmail(value);
        }}
        onBlur={() => runValidationTasks("email", email)}
        errorMessage={errors.email?.errorMessage}
        hasError={errors.email?.hasError}
        {...getOverrideProps(overrides, "email")}
      ></TextField>
      <TextField
        label="Username"
        isRequired={false}
        isReadOnly={false}
        value={username}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username: value,
              profilePicture,
              totalCOEarned,
              onlineTime,
              cotOnlineCount,
              walletAddress,
              isStaking,
              stakePoolId,
              stakePoolName,
              stakeAmount,
              stakeEpochRegistered,
              lastStakingCheck,
            };
            const result = onChange(modelFields);
            value = result?.username ?? value;
          }
          if (errors.username?.hasError) {
            runValidationTasks("username", value);
          }
          setUsername(value);
        }}
        onBlur={() => runValidationTasks("username", username)}
        errorMessage={errors.username?.errorMessage}
        hasError={errors.username?.hasError}
        {...getOverrideProps(overrides, "username")}
      ></TextField>
      <TextField
        label="Profile picture"
        isRequired={false}
        isReadOnly={false}
        value={profilePicture}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture: value,
              totalCOEarned,
              onlineTime,
              cotOnlineCount,
              walletAddress,
              isStaking,
              stakePoolId,
              stakePoolName,
              stakeAmount,
              stakeEpochRegistered,
              lastStakingCheck,
            };
            const result = onChange(modelFields);
            value = result?.profilePicture ?? value;
          }
          if (errors.profilePicture?.hasError) {
            runValidationTasks("profilePicture", value);
          }
          setProfilePicture(value);
        }}
        onBlur={() => runValidationTasks("profilePicture", profilePicture)}
        errorMessage={errors.profilePicture?.errorMessage}
        hasError={errors.profilePicture?.hasError}
        {...getOverrideProps(overrides, "profilePicture")}
      ></TextField>
      <TextField
        label="Total co earned"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={totalCOEarned}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture,
              totalCOEarned: value,
              onlineTime,
              cotOnlineCount,
              walletAddress,
              isStaking,
              stakePoolId,
              stakePoolName,
              stakeAmount,
              stakeEpochRegistered,
              lastStakingCheck,
            };
            const result = onChange(modelFields);
            value = result?.totalCOEarned ?? value;
          }
          if (errors.totalCOEarned?.hasError) {
            runValidationTasks("totalCOEarned", value);
          }
          setTotalCOEarned(value);
        }}
        onBlur={() => runValidationTasks("totalCOEarned", totalCOEarned)}
        errorMessage={errors.totalCOEarned?.errorMessage}
        hasError={errors.totalCOEarned?.hasError}
        {...getOverrideProps(overrides, "totalCOEarned")}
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
              email,
              username,
              profilePicture,
              totalCOEarned,
              onlineTime: value,
              cotOnlineCount,
              walletAddress,
              isStaking,
              stakePoolId,
              stakePoolName,
              stakeAmount,
              stakeEpochRegistered,
              lastStakingCheck,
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
      <TextField
        label="Cot online count"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={cotOnlineCount}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture,
              totalCOEarned,
              onlineTime,
              cotOnlineCount: value,
              walletAddress,
              isStaking,
              stakePoolId,
              stakePoolName,
              stakeAmount,
              stakeEpochRegistered,
              lastStakingCheck,
            };
            const result = onChange(modelFields);
            value = result?.cotOnlineCount ?? value;
          }
          if (errors.cotOnlineCount?.hasError) {
            runValidationTasks("cotOnlineCount", value);
          }
          setCotOnlineCount(value);
        }}
        onBlur={() => runValidationTasks("cotOnlineCount", cotOnlineCount)}
        errorMessage={errors.cotOnlineCount?.errorMessage}
        hasError={errors.cotOnlineCount?.hasError}
        {...getOverrideProps(overrides, "cotOnlineCount")}
      ></TextField>
      <TextField
        label="Wallet address"
        isRequired={false}
        isReadOnly={false}
        value={walletAddress}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture,
              totalCOEarned,
              onlineTime,
              cotOnlineCount,
              walletAddress: value,
              isStaking,
              stakePoolId,
              stakePoolName,
              stakeAmount,
              stakeEpochRegistered,
              lastStakingCheck,
            };
            const result = onChange(modelFields);
            value = result?.walletAddress ?? value;
          }
          if (errors.walletAddress?.hasError) {
            runValidationTasks("walletAddress", value);
          }
          setWalletAddress(value);
        }}
        onBlur={() => runValidationTasks("walletAddress", walletAddress)}
        errorMessage={errors.walletAddress?.errorMessage}
        hasError={errors.walletAddress?.hasError}
        {...getOverrideProps(overrides, "walletAddress")}
      ></TextField>
      <SwitchField
        label="Is staking"
        defaultChecked={false}
        isDisabled={false}
        isChecked={isStaking}
        onChange={(e) => {
          let value = e.target.checked;
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture,
              totalCOEarned,
              onlineTime,
              cotOnlineCount,
              walletAddress,
              isStaking: value,
              stakePoolId,
              stakePoolName,
              stakeAmount,
              stakeEpochRegistered,
              lastStakingCheck,
            };
            const result = onChange(modelFields);
            value = result?.isStaking ?? value;
          }
          if (errors.isStaking?.hasError) {
            runValidationTasks("isStaking", value);
          }
          setIsStaking(value);
        }}
        onBlur={() => runValidationTasks("isStaking", isStaking)}
        errorMessage={errors.isStaking?.errorMessage}
        hasError={errors.isStaking?.hasError}
        {...getOverrideProps(overrides, "isStaking")}
      ></SwitchField>
      <TextField
        label="Stake pool id"
        isRequired={false}
        isReadOnly={false}
        value={stakePoolId}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture,
              totalCOEarned,
              onlineTime,
              cotOnlineCount,
              walletAddress,
              isStaking,
              stakePoolId: value,
              stakePoolName,
              stakeAmount,
              stakeEpochRegistered,
              lastStakingCheck,
            };
            const result = onChange(modelFields);
            value = result?.stakePoolId ?? value;
          }
          if (errors.stakePoolId?.hasError) {
            runValidationTasks("stakePoolId", value);
          }
          setStakePoolId(value);
        }}
        onBlur={() => runValidationTasks("stakePoolId", stakePoolId)}
        errorMessage={errors.stakePoolId?.errorMessage}
        hasError={errors.stakePoolId?.hasError}
        {...getOverrideProps(overrides, "stakePoolId")}
      ></TextField>
      <TextField
        label="Stake pool name"
        isRequired={false}
        isReadOnly={false}
        value={stakePoolName}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture,
              totalCOEarned,
              onlineTime,
              cotOnlineCount,
              walletAddress,
              isStaking,
              stakePoolId,
              stakePoolName: value,
              stakeAmount,
              stakeEpochRegistered,
              lastStakingCheck,
            };
            const result = onChange(modelFields);
            value = result?.stakePoolName ?? value;
          }
          if (errors.stakePoolName?.hasError) {
            runValidationTasks("stakePoolName", value);
          }
          setStakePoolName(value);
        }}
        onBlur={() => runValidationTasks("stakePoolName", stakePoolName)}
        errorMessage={errors.stakePoolName?.errorMessage}
        hasError={errors.stakePoolName?.hasError}
        {...getOverrideProps(overrides, "stakePoolName")}
      ></TextField>
      <TextField
        label="Stake amount"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={stakeAmount}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture,
              totalCOEarned,
              onlineTime,
              cotOnlineCount,
              walletAddress,
              isStaking,
              stakePoolId,
              stakePoolName,
              stakeAmount: value,
              stakeEpochRegistered,
              lastStakingCheck,
            };
            const result = onChange(modelFields);
            value = result?.stakeAmount ?? value;
          }
          if (errors.stakeAmount?.hasError) {
            runValidationTasks("stakeAmount", value);
          }
          setStakeAmount(value);
        }}
        onBlur={() => runValidationTasks("stakeAmount", stakeAmount)}
        errorMessage={errors.stakeAmount?.errorMessage}
        hasError={errors.stakeAmount?.hasError}
        {...getOverrideProps(overrides, "stakeAmount")}
      ></TextField>
      <TextField
        label="Stake epoch registered"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={stakeEpochRegistered}
        onChange={(e) => {
          let value = isNaN(parseInt(e.target.value))
            ? e.target.value
            : parseInt(e.target.value);
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture,
              totalCOEarned,
              onlineTime,
              cotOnlineCount,
              walletAddress,
              isStaking,
              stakePoolId,
              stakePoolName,
              stakeAmount,
              stakeEpochRegistered: value,
              lastStakingCheck,
            };
            const result = onChange(modelFields);
            value = result?.stakeEpochRegistered ?? value;
          }
          if (errors.stakeEpochRegistered?.hasError) {
            runValidationTasks("stakeEpochRegistered", value);
          }
          setStakeEpochRegistered(value);
        }}
        onBlur={() =>
          runValidationTasks("stakeEpochRegistered", stakeEpochRegistered)
        }
        errorMessage={errors.stakeEpochRegistered?.errorMessage}
        hasError={errors.stakeEpochRegistered?.hasError}
        {...getOverrideProps(overrides, "stakeEpochRegistered")}
      ></TextField>
      <TextField
        label="Last staking check"
        isRequired={false}
        isReadOnly={false}
        type="datetime-local"
        value={lastStakingCheck && convertToLocal(new Date(lastStakingCheck))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              owner,
              email,
              username,
              profilePicture,
              totalCOEarned,
              onlineTime,
              cotOnlineCount,
              walletAddress,
              isStaking,
              stakePoolId,
              stakePoolName,
              stakeAmount,
              stakeEpochRegistered,
              lastStakingCheck: value,
            };
            const result = onChange(modelFields);
            value = result?.lastStakingCheck ?? value;
          }
          if (errors.lastStakingCheck?.hasError) {
            runValidationTasks("lastStakingCheck", value);
          }
          setLastStakingCheck(value);
        }}
        onBlur={() => runValidationTasks("lastStakingCheck", lastStakingCheck)}
        errorMessage={errors.lastStakingCheck?.errorMessage}
        hasError={errors.lastStakingCheck?.hasError}
        {...getOverrideProps(overrides, "lastStakingCheck")}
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
          isDisabled={!(idProp || userModelProp)}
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
              !(idProp || userModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
