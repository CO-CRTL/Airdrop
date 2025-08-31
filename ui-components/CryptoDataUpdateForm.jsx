/* eslint-disable */
"use client";
import * as React from "react";
import { Button, Flex, Grid, TextField } from "@aws-amplify/ui-react";
import { fetchByPath, getOverrideProps, validateField } from "./utils";
import { generateClient } from "aws-amplify/api";
import { getCryptoData } from "./graphql/queries";
import { updateCryptoData } from "./graphql/mutations";
const client = generateClient();
export default function CryptoDataUpdateForm(props) {
  const {
    id: idProp,
    cryptoData: cryptoDataModelProp,
    onSuccess,
    onError,
    onSubmit,
    onValidate,
    onChange,
    overrides,
    ...rest
  } = props;
  const initialValues = {
    coinId: "",
    symbol: "",
    name: "",
    currentPrice: "",
    priceChange24h: "",
    marketCap: "",
    lastUpdated: "",
  };
  const [coinId, setCoinId] = React.useState(initialValues.coinId);
  const [symbol, setSymbol] = React.useState(initialValues.symbol);
  const [name, setName] = React.useState(initialValues.name);
  const [currentPrice, setCurrentPrice] = React.useState(
    initialValues.currentPrice
  );
  const [priceChange24h, setPriceChange24h] = React.useState(
    initialValues.priceChange24h
  );
  const [marketCap, setMarketCap] = React.useState(initialValues.marketCap);
  const [lastUpdated, setLastUpdated] = React.useState(
    initialValues.lastUpdated
  );
  const [errors, setErrors] = React.useState({});
  const resetStateValues = () => {
    const cleanValues = cryptoDataRecord
      ? { ...initialValues, ...cryptoDataRecord }
      : initialValues;
    setCoinId(cleanValues.coinId);
    setSymbol(cleanValues.symbol);
    setName(cleanValues.name);
    setCurrentPrice(cleanValues.currentPrice);
    setPriceChange24h(cleanValues.priceChange24h);
    setMarketCap(cleanValues.marketCap);
    setLastUpdated(cleanValues.lastUpdated);
    setErrors({});
  };
  const [cryptoDataRecord, setCryptoDataRecord] =
    React.useState(cryptoDataModelProp);
  React.useEffect(() => {
    const queryData = async () => {
      const record = idProp
        ? (
            await client.graphql({
              query: getCryptoData.replaceAll("__typename", ""),
              variables: { id: idProp },
            })
          )?.data?.getCryptoData
        : cryptoDataModelProp;
      setCryptoDataRecord(record);
    };
    queryData();
  }, [idProp, cryptoDataModelProp]);
  React.useEffect(resetStateValues, [cryptoDataRecord]);
  const validations = {
    coinId: [{ type: "Required" }],
    symbol: [{ type: "Required" }],
    name: [{ type: "Required" }],
    currentPrice: [{ type: "Required" }],
    priceChange24h: [],
    marketCap: [],
    lastUpdated: [],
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
          coinId,
          symbol,
          name,
          currentPrice,
          priceChange24h: priceChange24h ?? null,
          marketCap: marketCap ?? null,
          lastUpdated: lastUpdated ?? null,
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
            query: updateCryptoData.replaceAll("__typename", ""),
            variables: {
              input: {
                id: cryptoDataRecord.id,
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
      {...getOverrideProps(overrides, "CryptoDataUpdateForm")}
      {...rest}
    >
      <TextField
        label="Coin id"
        isRequired={true}
        isReadOnly={false}
        value={coinId}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              coinId: value,
              symbol,
              name,
              currentPrice,
              priceChange24h,
              marketCap,
              lastUpdated,
            };
            const result = onChange(modelFields);
            value = result?.coinId ?? value;
          }
          if (errors.coinId?.hasError) {
            runValidationTasks("coinId", value);
          }
          setCoinId(value);
        }}
        onBlur={() => runValidationTasks("coinId", coinId)}
        errorMessage={errors.coinId?.errorMessage}
        hasError={errors.coinId?.hasError}
        {...getOverrideProps(overrides, "coinId")}
      ></TextField>
      <TextField
        label="Symbol"
        isRequired={true}
        isReadOnly={false}
        value={symbol}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              coinId,
              symbol: value,
              name,
              currentPrice,
              priceChange24h,
              marketCap,
              lastUpdated,
            };
            const result = onChange(modelFields);
            value = result?.symbol ?? value;
          }
          if (errors.symbol?.hasError) {
            runValidationTasks("symbol", value);
          }
          setSymbol(value);
        }}
        onBlur={() => runValidationTasks("symbol", symbol)}
        errorMessage={errors.symbol?.errorMessage}
        hasError={errors.symbol?.hasError}
        {...getOverrideProps(overrides, "symbol")}
      ></TextField>
      <TextField
        label="Name"
        isRequired={true}
        isReadOnly={false}
        value={name}
        onChange={(e) => {
          let { value } = e.target;
          if (onChange) {
            const modelFields = {
              coinId,
              symbol,
              name: value,
              currentPrice,
              priceChange24h,
              marketCap,
              lastUpdated,
            };
            const result = onChange(modelFields);
            value = result?.name ?? value;
          }
          if (errors.name?.hasError) {
            runValidationTasks("name", value);
          }
          setName(value);
        }}
        onBlur={() => runValidationTasks("name", name)}
        errorMessage={errors.name?.errorMessage}
        hasError={errors.name?.hasError}
        {...getOverrideProps(overrides, "name")}
      ></TextField>
      <TextField
        label="Current price"
        isRequired={true}
        isReadOnly={false}
        type="number"
        step="any"
        value={currentPrice}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              coinId,
              symbol,
              name,
              currentPrice: value,
              priceChange24h,
              marketCap,
              lastUpdated,
            };
            const result = onChange(modelFields);
            value = result?.currentPrice ?? value;
          }
          if (errors.currentPrice?.hasError) {
            runValidationTasks("currentPrice", value);
          }
          setCurrentPrice(value);
        }}
        onBlur={() => runValidationTasks("currentPrice", currentPrice)}
        errorMessage={errors.currentPrice?.errorMessage}
        hasError={errors.currentPrice?.hasError}
        {...getOverrideProps(overrides, "currentPrice")}
      ></TextField>
      <TextField
        label="Price change24h"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={priceChange24h}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              coinId,
              symbol,
              name,
              currentPrice,
              priceChange24h: value,
              marketCap,
              lastUpdated,
            };
            const result = onChange(modelFields);
            value = result?.priceChange24h ?? value;
          }
          if (errors.priceChange24h?.hasError) {
            runValidationTasks("priceChange24h", value);
          }
          setPriceChange24h(value);
        }}
        onBlur={() => runValidationTasks("priceChange24h", priceChange24h)}
        errorMessage={errors.priceChange24h?.errorMessage}
        hasError={errors.priceChange24h?.hasError}
        {...getOverrideProps(overrides, "priceChange24h")}
      ></TextField>
      <TextField
        label="Market cap"
        isRequired={false}
        isReadOnly={false}
        type="number"
        step="any"
        value={marketCap}
        onChange={(e) => {
          let value = isNaN(parseFloat(e.target.value))
            ? e.target.value
            : parseFloat(e.target.value);
          if (onChange) {
            const modelFields = {
              coinId,
              symbol,
              name,
              currentPrice,
              priceChange24h,
              marketCap: value,
              lastUpdated,
            };
            const result = onChange(modelFields);
            value = result?.marketCap ?? value;
          }
          if (errors.marketCap?.hasError) {
            runValidationTasks("marketCap", value);
          }
          setMarketCap(value);
        }}
        onBlur={() => runValidationTasks("marketCap", marketCap)}
        errorMessage={errors.marketCap?.errorMessage}
        hasError={errors.marketCap?.hasError}
        {...getOverrideProps(overrides, "marketCap")}
      ></TextField>
      <TextField
        label="Last updated"
        isRequired={false}
        isReadOnly={false}
        type="datetime-local"
        value={lastUpdated && convertToLocal(new Date(lastUpdated))}
        onChange={(e) => {
          let value =
            e.target.value === "" ? "" : new Date(e.target.value).toISOString();
          if (onChange) {
            const modelFields = {
              coinId,
              symbol,
              name,
              currentPrice,
              priceChange24h,
              marketCap,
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
          isDisabled={!(idProp || cryptoDataModelProp)}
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
              !(idProp || cryptoDataModelProp) ||
              Object.values(errors).some((e) => e?.hasError)
            }
            {...getOverrideProps(overrides, "SubmitButton")}
          ></Button>
        </Flex>
      </Flex>
    </Grid>
  );
}
